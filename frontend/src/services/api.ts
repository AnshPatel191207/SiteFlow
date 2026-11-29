import {
  AttendanceRow,
  AttendanceStatus,
  Booking,
  BookingStatus,
  CompanyKPIs,
  Customer,
  DocMeta,
  FlatShopImportRow,
  FlatShopInventory,
  Invoice,
  JointBuyer,
  Material,
  Payment,
  PaymentMode,
  ProgressEntry,
  Site,
  SiteOverview,
  SiteStatus,
  StockTxType,
  StockTx,
  User,
  Worker,
} from '../types';
import { ApiError, dispatch } from './localdb';

// When API_BASE_URL is set (real backend), fetch is used; otherwise the local
// engine handles everything so the app is fully functional offline / on web.
const API_BASE_URL = (process.env.EXPO_PUBLIC_API_BASE_URL || '').trim();
const USE_REMOTE = API_BASE_URL.length > 0;

let authToken: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setToken(token: string | null): void {
  authToken = token;
}
export function setUnauthorizedHandler(fn: () => void): void {
  onUnauthorized = fn;
}

interface Options {
  method?: string;
  body?: Record<string, unknown>;
  query?: Record<string, string | number | undefined>;
}

function buildQuery(query?: Options['query']): Record<string, string> {
  const out: Record<string, string> = {};
  if (query)
    for (const [k, v] of Object.entries(query)) if (v !== undefined && v !== '') out[k] = String(v);
  return out;
}

async function request<T>(path: string, opts: Options = {}): Promise<T> {
  const method = opts.method || 'GET';
  const query = buildQuery(opts.query);
  try {
    if (USE_REMOTE) {
      const qs = Object.keys(query).length
        ? '?' + new URLSearchParams(query).toString()
        : '';
      const res = await fetch(`${API_BASE_URL}/api${path}${qs}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        body: opts.body ? JSON.stringify(opts.body) : undefined,
      });
      if (res.status === 401) {
        // If login itself failed with 401, it's bad credentials, don't trigger session expiry
        if (!path.startsWith('/auth/login') && !path.startsWith('/auth/register')) {
          onUnauthorized?.();
        }
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error || (path.startsWith('/auth/login') ? 'Invalid email or password' : 'Session expired. Please sign in again.'));
      }
      const json = (await res.json()) as T & { error?: string };
      if (!res.ok) throw new Error(json.error || `Request failed (${res.status})`);
      return json;
    }
    // local engine
    const result = (await dispatch({
      method,
      path,
      body: opts.body,
      query,
      token: authToken || undefined,
    })) as T;
    return typeof structuredClone === 'function'
      ? structuredClone(result)
      : JSON.parse(JSON.stringify(result));
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 401) onUnauthorized?.();
      throw new Error(err.message);
    }
    throw err instanceof Error ? err : new Error('Network error');
  }
}

/* ==================== typed endpoints ==================== */
import type { Broker, BrokerAction, MonthlyReport } from '../utils/partners';
export const api = {
  brokers: (siteId: string) => request<{ brokers: Broker[] }>(`/sites/${siteId}/brokers`),
  manageBroker: (siteId: string, body: BrokerAction) => request<{ brokers: Broker[] }>(`/sites/${siteId}/brokers`, {method:'POST',body}),
  monthlyReport: (siteId: string, monthOrFromDate: string, toDate?: string) =>
    request<MonthlyReport>(`/sites/${siteId}/monthly-report`, {
      query: toDate ? { fromDate: monthOrFromDate, toDate } : { month: monthOrFromDate },
    }),
  // auth
  login: (email: string, password: string) =>
    request<{ token: string; user: User }>('/auth/login', { method: 'POST', body: { email, password } }),
  register: (name: string, email: string, password: string, role: string) =>
    request<{ token: string; user: User }>('/auth/register', {
      method: 'POST',
      body: { name, email, password, role },
    }),
  me: () => request<{ user: User }>('/auth/me'),
  seedDemo: () => request<{ ok: boolean; message: string }>('/seed/demo', { method: 'POST' }),

  // sites
  getSites: () => request<{ sites: Site[] }>('/sites'),
  createSite: (body: { name: string; location: string; status: SiteStatus; totalUnits: number }) =>
    request<{ site: Site }>('/sites', { method: 'POST', body }),
  updateSite: (id: string, body: Partial<Site>) =>
    request<{ site: Site }>(`/sites/${id}`, { method: 'PATCH', body }),
  deleteSite: (id: string, force = false) =>
    request<{ ok: boolean }>(`/sites/${id}`, { method: 'DELETE', query: force ? { force: '1' } : {} }),

  // workers
  getWorkers: (siteId?: string, activeOnly = false) =>
    request<{ workers: Worker[] }>('/workers', {
      query: { siteId, activeOnly: activeOnly ? '1' : undefined },
    }),
  createWorker: (body: {
    name: string;
    trade: string;
    phone: string;
    dailyWage: number;
    siteId: string;
  }) => request<{ worker: Worker }>('/workers', { method: 'POST', body }),
  updateWorker: (id: string, body: Partial<Worker>) =>
    request<{ worker: Worker }>(`/workers/${id}`, { method: 'PATCH', body }),
  deleteWorker: (id: string) => request<{ ok: boolean }>(`/workers/${id}`, { method: 'DELETE' }),

  // progress
  getProgress: (siteId: string) =>
    request<{ entries: ProgressEntry[] }>(`/sites/${siteId}/progress`),
  updateProgress: (
    siteId: string,
    id: string,
    body: Partial<Pick<ProgressEntry, 'stage' | 'notes' | 'percentComplete' | 'mediaUri' | 'mediaType' | 'location'>> & { mediaBase64?: string },
  ) => request<{ entry: ProgressEntry }>(`/sites/${siteId}/progress/${id}`, { method: 'PATCH', body }),
  deleteProgress: (siteId: string, id: string) => request<{ ok: boolean }>(`/sites/${siteId}/progress/${id}`, { method: 'DELETE' }),
  addProgress: (
    siteId: string,
    body: {
      date: string;
      stage: string;
      percentComplete: number;
      notes: string;
      mediaBase64?: string;
      mediaType?: 'image' | 'video';
      location?: {
        latitude: number;
        longitude: number;
        accuracy?: number | null;
        address?: string | null;
      } | null;
    },
  ) => request<{ entry: ProgressEntry }>(`/sites/${siteId}/progress`, { method: 'POST', body }),

  // attendance
  getAttendance: (siteId: string, date: string) =>
    request<{ date: string; sheet: AttendanceRow[] }>(`/sites/${siteId}/attendance`, {
      query: { date },
    }),
  markAttendance: (siteId: string, workerId: string, date: string, status: AttendanceStatus) =>
    request<{ ok: boolean }>(`/sites/${siteId}/attendance`, {
      method: 'POST',
      body: { workerId, date, status },
    }),
  bulkAttendance: (siteId: string, date: string, status: AttendanceStatus) =>
    request<{ ok: boolean; count: number }>(`/sites/${siteId}/attendance/bulk`, {
      method: 'POST',
      body: { date, status },
    }),

  // materials
  getMaterials: (siteId: string) =>
    request<{ materials: Material[]; history: StockTx[] }>(`/sites/${siteId}/materials`),
  createMaterial: (
    siteId: string,
    body: { name: string; unit: string; stockQty: number; rate: number; reorderLevel: number },
  ) => request<{ material: Material }>(`/sites/${siteId}/materials`, { method: 'POST', body }),
  updateMaterial: (id: string, body: Partial<Material>) =>
    request<{ material: Material }>(`/materials/${id}`, { method: 'PATCH', body }),
  deleteMaterial: (id: string) => request<{ ok: boolean }>(`/materials/${id}`, { method: 'DELETE' }),
  moveStock: (id: string, type: StockTxType, qty: number, note: string) =>
    request<{ material: Material }>(`/materials/${id}/move`, {
      method: 'POST',
      body: { type, qty, note },
    }),

  reversePayment: (id: string) => request(`/payments/${id}/reverse`, { method: 'POST' }),
  deleteReceipt: (id: string) => request(`/payments/${id}/receipt`, { method: 'DELETE' }),
  nextReceiptSerial: (scope: string) => request<{ serial: number }>('/receipt-serial', { method: 'POST', body: { scope } }),
  // bookings + payments
  getBookings: (siteId: string) =>
    request<{ bookings: Booking[] }>(`/sites/${siteId}/bookings`),
  createBooking: (
    siteId: string,
    body: {
      buyerName: string;
      buyerPhone: string;
      unitRef: string;
      amount: number;
      tokenAmount: number;
      paymentPlan?: string;
      status: BookingStatus;
      jointBuyers?: JointBuyer[];
      skipTokenRecord?: boolean;
      tokenPayment?: {
        date?: string;
        bankName?: string;
        refNo?: string;
        note?: string;
      };
      contact?: {
        email?: string;
        pan?: string;
        address?: string;
        brokerId?: string;
        brokerName?: string;
        notes?: string;
        convertingLeadId?: string;
      };
    },
  ) => request<{ booking: Booking; payment?: Payment; customer?: Customer }>(`/sites/${siteId}/bookings`, { method: 'POST', body }),
  updateBooking: (id: string, body: Partial<Booking>) =>
    request<{ booking: Booking }>(`/bookings/${id}`, { method: 'PATCH', body }),
  deleteBooking: (id: string) => request<{ ok: boolean }>(`/bookings/${id}`, { method: 'DELETE' }),
  getPayments: (bookingId: string) =>
    request<{ payments: Payment[] }>(`/bookings/${bookingId}/payments`),
  getSitePayments: (siteId: string) =>
    request<{ payments: Payment[] }>(`/sites/${siteId}/payments`),
  addPayment: (
    bookingId: string,
    body: {
      amount: number;
      mode: PaymentMode;
      note?: string;
      date: string;
      bankName?: string;
      bankBranch?: string;
      refNo?: string;
    },
  ) => request<{ payment: Payment }>(`/bookings/${bookingId}/payments`, { method: 'POST', body }),

  // invoices
  getInvoices: (siteId: string) =>
    request<{ invoices: Invoice[] }>(`/sites/${siteId}/invoices`),
  createInvoice: (siteId: string, bookingId: string, taxPercent: number) =>
    request<{ invoice: Invoice }>(`/sites/${siteId}/invoices`, {
      method: 'POST',
      body: { bookingId, taxPercent },
    }),

  // customers (CRUD)
  getCustomers: (siteId: string) =>
    request<{ customers: Customer[] }>(`/sites/${siteId}/customers`),
  createCustomer: (
    siteId: string,
    body: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>,
  ) => request<{ customer: Customer }>(`/sites/${siteId}/customers`, { method: 'POST', body }),
  editBookingContact: (id: string, body: Partial<Customer>) => request<{ booking: Booking; customer: Customer }>(`/bookings/${id}/contact`, {method:'PATCH',body}),
  updateCustomer: (id: string, body: Partial<Customer>) =>
    request<{ customer: Customer }>(`/customers/${id}`, { method: 'PATCH', body }),
  deleteCustomer: (id: string) => request<{ ok: boolean }>(`/customers/${id}`, { method: 'DELETE' }),

  // bulk import
  importBookings: (siteId: string, rows: { buyerName?: string; buyerPhone?: string; unitRef?: string; amount?: number; tokenAmount?: number; status?: string }[]) =>
    request<{ ok: boolean; created: Array<{ id: string; buyerName: string; unitRef: string; amount: number }>; errors: string[] }>(`/sites/${siteId}/import/bookings`, { method: 'POST', body: { rows } }),

  // inventory (flats & shops)
  getInventory: (
    siteId: string,
    query?: { block?: string; floor?: string; isShop?: string; status?: string; search?: string },
  ) => request<{ inventory: FlatShopInventory[] }>(`/sites/${siteId}/inventory`, { query }),
  updateInventoryUnit: (id: string, body: Partial<FlatShopInventory>) =>
    request<{ unit: FlatShopInventory }>(`/inventory/${id}`, { method: 'PATCH', body }),
  createInventoryUnit: (
    siteId: string,
    body: Omit<FlatShopInventory, 'id' | 'createdAt' | 'updatedAt'>,
  ) => request<{ unit: FlatShopInventory }>(`/sites/${siteId}/inventory`, { method: 'POST', body }),
  deleteInventoryUnit: (id: string) =>
    request<{ ok: boolean }>(`/inventory/${id}`, { method: 'DELETE' }),
  importInventory: (siteId: string, rows: FlatShopImportRow[]) =>
    request<{ ok: boolean; count: number; errors: string[] }>(`/sites/${siteId}/import/inventory`, {
      method: 'POST',
      body: { rows },
    }),

  // documents
  getDocuments: (siteId: string) =>
    request<{ documents: DocMeta[] }>(`/sites/${siteId}/documents`),
  uploadDocument: (
    siteId: string,
    body: { title: string; category: string; mimeType: string; size: number; base64: string },
  ) => request<{ document: DocMeta }>(`/sites/${siteId}/documents`, { method: 'POST', body }),
  downloadDocument: (id: string) =>
    request<{ title: string; mimeType: string; size: number; base64: string }>(
      `/documents/${id}/download`,
    ),
  deleteDocument: (id: string) => request<{ ok: boolean }>(`/documents/${id}`, { method: 'DELETE' }),

  // overview
  getOverview: () => request<{ kpis: CompanyKPIs }>('/overview'),
  getSiteOverview: (siteId: string) => request<SiteOverview>(`/sites/${siteId}/overview`),
};

export type Api = typeof api;