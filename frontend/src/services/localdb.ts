import { isBookingContact } from '../utils/bookingContact';
import { Broker, BrokerAction, brokerTotals, commissionFor, MonthlyReport } from '../utils/partners';
import { mobileError } from '../utils/phone';
import { fmtMoney } from '../utils/format';
import { storeFile, readFile, removeFile } from './documentStorage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AttendanceRow,
  AttendanceStatus,
  Booking,
  BookingStatus,
  Customer,
  DocMeta,
  FlatShopImportRow,
  FlatShopInventory,
  Invoice,
  Material,
  Payment,
  PaymentMode,
  ProgressEntry,
  Role,
  Site,
  SiteStatus,
  StockTx,
  User,
  Worker,
} from '../types';
import { amountInWords, round2, todayStr } from '../utils/format';
import santoraInventoryData from '../data/santoraInventory.json';

const STORAGE_KEY = 'siteflow.db.v1';

interface StoredUser extends User {
  password: string;
}
interface AttendanceRec {
  id: string;
  siteId: string;
  date: string;
  workerId: string;
  status: AttendanceStatus;
}
interface DocRec extends DocMeta {
  base64?: string;
}

interface DB {
  brokers: Broker[];
  correctedSantoraA101Price?: boolean;
  operationsSeeded?: boolean;
  receiptCounters: Record<string, number>;
  users: StoredUser[];
  sites: Site[];
  workers: Worker[];
  progress: ProgressEntry[];
  attendance: AttendanceRec[];
  materials: Material[];
  stockTx: StockTx[];
  bookings: Omit<Booking, 'collected'>[];
  payments: Payment[];
  invoices: Invoice[];
  documents: DocRec[];
  flatShopInventory: FlatShopInventory[];
  customers: Customer[];
}

let db: DB | null = null;

function empty(): DB {
  return {
    brokers: [],
    receiptCounters: {},
    users: [],
    sites: [],
    workers: [],
    progress: [],
    attendance: [],
    materials: [],
    stockTx: [],
    bookings: [],
    payments: [],
    invoices: [],
    documents: [],
    flatShopInventory: [],
    customers: [],
  };
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function publicUser(user: StoredUser): User {
  const { password: _password, ...result } = user;
  return result;
}

function nextSerial(database: DB, _scope?: string) {
  const key = 'project-receipts';
  database.receiptCounters[key] = (database.receiptCounters[key] || 0) + 1;
  return database.receiptCounters[key];
}

function recordToken(database: DB, booking: Omit<Booking, 'collected'>) {
  if (booking.tokenAmount <= 0) return;
  database.payments.push({
    id: 'token-' + booking.id, bookingId: booking.id, siteId: booking.siteId,
    amount: booking.tokenAmount, mode: 'unspecified', note: 'Booking token',
    date: booking.createdAt.slice(0, 10), createdAt: booking.createdAt,
    receiptSerial: nextSerial(database),
  });
}

function seedOperations(database: DB, siteId: string) {
  const date = todayStr();
  const createdAt = new Date().toISOString();
  for (const [name, trade, dailyWage] of [['Kiran Patel', 'Mason', 850], ['Nisha Shah', 'Electrician', 950]] as const) {
    const id = 'demo-worker-' + trade;
    if (!database.workers.some(w => w.id === id)) database.workers.push({ id, siteId, name, trade, dailyWage, phone: '', active: true });
    if (!database.attendance.some(a => a.workerId === id && a.date === date)) database.attendance.push({ id: id + date, workerId: id, siteId, date, status: 'present' });
  }
  if (!database.materials.some(m => m.id === 'demo-steel')) database.materials.push({ id: 'demo-steel', siteId, name: 'TMT steel bars', unit: 'kg', stockQty: 540, rate: 62, reorderLevel: 150 });
  if (!database.progress.some(p => p.id === 'demo-slab')) database.progress.push({ id: 'demo-slab', siteId, date, createdAt, stage: 'Structure', percentComplete: 35, notes: 'Block A slab inspection completed.' });
  if (!database.materials.some(m => m.id === 'demo-cement')) database.materials.push({ id: 'demo-cement', siteId, name: 'OPC cement', unit: 'bags', stockQty: 72, rate: 380, reorderLevel: 25 });
  if (!database.documents.some(d => d.id === 'demo-handover')) {
    const content = 'Site handover notes: Block A slab inspected. Cement delivery recorded.';
    database.documents.push({ id: 'demo-handover', title: 'Site handover notes.txt', category: 'Other', siteId, mimeType: 'text/plain', size: content.length, base64: btoa(content), createdAt });
  }
}

async function loadDb(): Promise<DB> {
  if (db) return db;
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  const parsed = stored ? (JSON.parse(stored) as Partial<DB>) : {};
  db = { ...empty(), ...parsed };

  for (const payment of db.payments) {
    if (payment.receiptSerial == null) payment.receiptSerial = nextSerial(db);
  }

  // Ensure default accounts
  seedUsers(db);

  if (!db.customers) db.customers = [];

  // Seed or sync customers from bookings if not yet present
  if (db.customers.length === 0 && db.bookings.length > 0) {
    for (const b of db.bookings) {
      if (b.buyerName && !db.customers.some((c) => c.name.toLowerCase() === b.buyerName.toLowerCase())) {
        db.customers.push({
          id: `cust-${b.id}`,
          siteId: b.siteId,
          name: b.buyerName,
          phone: b.buyerPhone || '',
          unitRef: b.unitRef || '',
          pan: (b as any).buyerPan || '',
          age: (b as any).buyerAge || '૪૦',
          occupation: (b as any).buyerOccupation || 'વેપાર / નોકરી',
          address: (b as any).buyerAddress || 'અમદાવાદ, ગુજરાત',
          createdAt: b.createdAt,
        });
      }
    }
  }

  // Ensure Santora site is seeded on initial database setup
  const santoraSiteId = 'site-santora';
  let santoraSite = db.sites.find((s) => s.id === santoraSiteId || s.name.toLowerCase() === 'santora');
  if (!santoraSite && (!stored || db.sites.length === 0)) {
    santoraSite = {
      id: santoraSiteId,
      name: 'Santora',
      location: 'Surat, Gujarat',
      status: 'active',
      totalUnits: (santoraInventoryData as unknown as FlatShopInventory[]).length,
      createdBy: 'owner',
      createdAt: new Date().toISOString(),
    };
    db.sites.unshift(santoraSite);
  }

  // Ensure Santora inventory units exist in flatShopInventory
  const rawList = santoraInventoryData as unknown as FlatShopInventory[];
  const existingUnitNos = new Set(
    db.flatShopInventory.filter((u) => u.siteId === santoraSiteId).map((u) => u.unitNo)
  );
  const missingUnits = rawList.filter((item) => !existingUnitNos.has(item.unitNo));
  if (missingUnits.length > 0) {
    const items: FlatShopInventory[] = missingUnits.map((item) => ({
      ...item,
      siteId: santoraSiteId,
      status: item.status || 'available',
    }));
    db.flatShopInventory.push(...items);
  }

  // Repair records copied from A-101's original seed price, including the
  // sale value captured when a broker converted a lead into a deal.
  if (!db.correctedSantoraA101Price) {
    const previousPrice = 4040000;
    const price = rawList.find(unit => unit.id === 'santora-A-101')!.saleDeedAmount;
    const unit = db.flatShopInventory.find(u => u.siteId === santoraSiteId && u.id === 'santora-A-101');
    if (unit?.saleDeedAmount === previousPrice) unit.saleDeedAmount = price;
    const isA101 = (ref: string) => ref.trim().toUpperCase() === 'A-101';
    for (const booking of db.bookings) {
      if (booking.siteId === santoraSiteId && isA101(booking.unitRef) && booking.amount === previousPrice) booking.amount = price;
    }
    for (const broker of db.brokers) {
      if (broker.siteId !== santoraSiteId) continue;
      for (const { deal } of broker.leads) {
        if (deal && isA101(deal.unit) && deal.amount === previousPrice) {
          deal.amount = price;
          deal.commission = commissionFor(price, deal.rate);
        }
      }
    }
    db.correctedSantoraA101Price = true;
    await saveDb();
  }

  // Update Shop 37 if previously seeded with 0
  const shop37 = db.flatShopInventory.find((u) => u.siteId === santoraSiteId && u.unitNo === 'Shop 37');
  if (shop37 && !shop37.updatedAt && !shop37.saleDeedAmount) {
    shop37.saleDeedAmount = 3245000;
    shop37.reraCarpetAreaSqmt = 31.81;
  }

  if (santoraSite) {
    santoraSite.totalUnits = db.flatShopInventory.filter((u) => u.siteId === santoraSiteId).length;
  }

  if (santoraSite && !db.operationsSeeded) {
    seedOperations(db, santoraSite.id);
    db.operationsSeeded = true;
    await saveDb();
  }
  return db;
}

function linkBookingCustomer(database: DB, booking: Omit<Booking, 'collected'>) {
  if (!booking.buyerName) return;
  let customer = database.customers.find(candidate => isBookingContact(candidate, booking));
  if (!customer) {
    customer = {
      id: 'cust-' + booking.id, siteId: booking.siteId, name: booking.buyerName,
      phone: booking.buyerPhone, createdAt: booking.createdAt
    };
    database.customers.push(customer);
  }
  booking.customerId = customer.id;
  if (booking.unitRef) customer.unitRef = booking.unitRef;
  if (booking.buyerPhone) customer.phone = booking.buyerPhone;
  return customer;
}

function syncUnitBookings(database: DB, unit: FlatShopInventory, previousRef: string, updatePrice: boolean) {
  const linked = new Set<string>();
  for (const booking of database.bookings) {
    if (booking.siteId !== unit.siteId || booking.status === 'cancelled' ||
      booking.unitRef.trim().toLowerCase() !== previousRef.trim().toLowerCase()) continue;
    const customer = database.customers.find(candidate => isBookingContact(candidate, booking));
    if (customer && customer.unitRef === previousRef) customer.unitRef = unit.unitNo;
    booking.unitRef = unit.unitNo;
    if (updatePrice) booking.amount = unit.saleDeedAmount;
    linked.add(booking.id);
  }
  for (const broker of database.brokers.filter(b => b.siteId === unit.siteId)) {
    for (const { deal } of broker.leads) {
      if (!deal || !linked.has(deal.bookingId)) continue;
      deal.unit = unit.unitNo;
      if (updatePrice) {
        deal.amount = unit.saleDeedAmount;
        deal.commission = commissionFor(deal.amount, deal.rate);
      }
    }
  }
}

async function saveDb(): Promise<void> {
  if (db) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function userFromToken(database: DB, token?: string): StoredUser {
  const id = token?.startsWith('local:') ? token.slice(6) : '';
  const user = database.users.find((candidate) => candidate.id === id);
  if (!user) throw new ApiError(401, 'Unauthorized');
  return user;
}

function seedUsers(database: DB): void {
  const accounts: Array<[string, string, Role, string]> = [
    ['owner', 'owner@siteflow.app', 'owner', 'Demo Owner'],
    ['supervisor', 'supervisor@siteflow.app', 'supervisor', 'Demo Supervisor'],
    ['office', 'office@siteflow.app', 'office', 'Demo Office'],
    ['accountant', 'accountant@siteflow.app', 'accountant', 'Demo Accountant'],
  ];
  for (const [id, email, role, name] of accounts) {
    if (!database.users.some((user) => user.email === email)) {
      database.users.push({ id, email, role, name, password: 'demo1234' });
    }
  }
}

function collectedFor(database: DB, bookingId: string): number {
  return round2(
    database.payments
      .filter((payment) => payment.bookingId === bookingId)
      .reduce((total, payment) => total + (payment.reversed ? 0 : payment.amount), 0),
  );
}

function bookingWithCollected(database: DB, booking: Omit<Booking, 'collected'>): Booking {
  return { ...booking, collected: collectedFor(database, booking.id) };
}

function progressHistory(database: DB, siteId: string) {
  return database.progress.filter(entry => entry.siteId === siteId).reverse().sort((a, b) =>
    b.date.localeCompare(a.date) || (b.createdAt || '').localeCompare(a.createdAt || ''));

}

function projectReport(db: DB, site: Site, month: string, fromDate?: string, toDate?: string): MonthlyReport {
  const reportDate = (value: string) => {
    if (!value) return '';
    if (/^\d{2}-\d{2}-\d{4}$/.test(value)) {
      const [day, mon, yr] = value.split('-');
      return `${yr}-${mon}-${day}`;
    }
    if (value.length <= 10) return value;
    const date = new Date(value);
    if (isNaN(date.getTime())) return value.slice(0, 10);
    return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
  };
  const within = (date: string) => {
    const d = reportDate(date);
    if (!d) return false;
    if (fromDate && toDate) return d >= fromDate && d <= toDate;
    if (fromDate) return d >= fromDate;
    if (toDate) return d <= toDate;
    return d.slice(0, 7) === month;
  };
  const bookings = db.bookings.filter(b => b.siteId === site.id && within(b.createdAt));
  const payments = db.payments.filter(p => p.siteId === site.id && within(p.date));
  const bookingName = (id: string) => db.bookings.find(b => b.id === id)?.buyerName || '—';
  const partners = db.brokers.filter(b => b.siteId === site.id);
  const deals = partners.flatMap(b => b.leads.flatMap(l => l.deal && within(l.deal.date) ? [{ name: b.name, lead: l.name, ...l.deal }] : []));
  const payouts = partners.flatMap(b => b.payouts.filter(p => within(p.date)).map(p => ({ name: b.name, ...p })));
  const inventory = db.flatShopInventory.filter(u => u.siteId === site.id);
  const periodLabel = fromDate && toDate ? `${fromDate} to ${toDate}` : month;
  const report: MonthlyReport = {
    site: site.name, month: periodLabel, metrics: [
      ['Bookings', String(bookings.length)],
      ['Booked value', fmtMoney(bookings.filter(b => b.status !== 'cancelled').reduce((s, b) => s + b.amount, 0))],
      ['Collections', fmtMoney(payments.filter(p => !p.reversed).reduce((s, p) => s + p.amount, 0))],
      ['Commission earned', fmtMoney(deals.reduce((s, d) => s + commissionFor(d.amount, d.rate), 0))],
    ], sections: []
  };
  const section = (title: string, columns: string[], rows: string[][]) => report.sections.push({ title, columns, rows });
  section('Bookings', ['Date', 'Buyer', 'Unit', 'Status', 'Value'], bookings.map(b => [reportDate(b.createdAt), b.buyerName, b.unitRef, b.status, fmtMoney(b.amount)]));
  section('Payment history', ['Date', 'Buyer', 'Method', 'Status', 'Amount'], payments.map(p => [p.date, bookingName(p.bookingId), p.mode, p.reversed ? 'Reversed' : 'Received', fmtMoney(p.amount)]));
  section('Invoices', ['Date', 'Number', 'Buyer', 'Total'], db.invoices.filter(i => i.siteId === site.id && within(i.date)).map(i => [i.date, i.number, bookingName(i.bookingId), fmtMoney(i.total)]));
  section('New customers', ['Date', 'Customer', 'Unit'], db.customers.filter(c => c.siteId === site.id && within(c.createdAt)).map(c => [reportDate(c.createdAt), c.name, c.unitRef || '—']));
  section('Broker performance', ['Broker', 'Leads added', 'Deals won', 'Commission earned', 'Commission paid'], partners.map(b => {
    const wins = b.leads.flatMap(l => l.deal && within(l.deal.date) ? [l.deal] : []);
    const paid = b.payouts.filter(p => within(p.date)).reduce((sum, p) => sum + p.amount, 0);
    return [b.name, String(b.leads.filter(l => within(l.date)).length), String(wins.length),
    fmtMoney(wins.reduce((sum, d) => sum + commissionFor(d.amount, d.rate), 0)), fmtMoney(paid)];
  }));
  section('Broker leads', ['Date', 'Broker', 'Prospect', 'Current stage'], partners.flatMap(b => b.leads.filter(l => within(l.date)).map(l => [l.date, b.name, l.name, l.stage])));
  section('Broker deals', ['Date', 'Broker', 'Unit', 'Deal value', 'Commission'], deals.map(d => [d.date, d.name, d.unit, fmtMoney(d.amount), fmtMoney(commissionFor(d.amount, d.rate))]));
  section('Commission payments', ['Date', 'Broker', 'Reference', 'Paid'], payouts.map(p => [p.date, p.name, p.reference, fmtMoney(p.amount)]));
  section('Progress history', ['Date', 'Stage', 'Complete', 'Notes'], progressHistory(db, site.id).filter(p => within(p.date)).map(p => [p.date, p.stage, p.percentComplete + '%', p.notes]));
  section('Attendance', ['Date', 'Worker', 'Status'], db.attendance.filter(a => a.siteId === site.id && within(a.date)).map(a => [a.date, db.workers.find(w => w.id === a.workerId)?.name || '—', a.status]));
  section('Stock movements', ['Date', 'Material', 'Movement', 'Quantity'], db.stockTx.filter(t => t.siteId === site.id && within(t.createdAt)).map(t => [reportDate(t.createdAt), db.materials.find(m => m.id === t.materialId)?.name || t.materialName || 'Removed material', t.type, String(t.qty)]));
  section('Uploaded files', ['Date', 'File', 'Category'], db.documents.filter(d => d.siteId === site.id && within(d.createdAt)).map(d => [reportDate(d.createdAt), d.title, d.category]));
  section('Inventory · current snapshot', ['Status', 'Units'], ['available', 'booked', 'registered', 'blocked'].map(status => [status, String(inventory.filter(u => u.status === status).length)]));
  section('Materials · current snapshot', ['Material', 'On hand', 'Unit'], db.materials.filter(m => m.siteId === site.id).map(m => [m.name, String(m.stockQty), m.unit]));
  section('Workforce · current snapshot', ['Worker', 'Trade', 'Status'], db.workers.filter(w => w.siteId === site.id).map(w => [w.name, w.trade, w.active ? 'Active' : 'Inactive']));
  return report;
}

function overviewForSite(database: DB, siteId: string): {
  progress: { percentComplete: number; stage: string; date: string } | null;
  workers: number;
  attendanceToday: { present: number; half: number; marked: number };
  movements: StockTx[];
  bookings: { count: number; value: number };
  collected: number;
  outstanding: number;
  recentBookings: Booking[];
  recentPayments: Payment[];
  lowStock: Material[];
} {
  const today = todayStr();
  const siteBookings = database.bookings.filter((booking) => booking.siteId === siteId);
  const sitePayments = database.payments.filter((payment) => payment.siteId === siteId);
  const siteMaterials = database.materials.filter((material) => material.siteId === siteId);
  const collected = round2(sitePayments.reduce((total, payment) => total + (payment.reversed ? 0 : payment.amount), 0));
  const value = round2(siteBookings.reduce((total, booking) => total + booking.amount, 0));
  const progress = progressHistory(database, siteId)[0];
  const attendance = database.attendance.filter(
    (record) => record.siteId === siteId && record.date === today,
  );
  const movements = database.stockTx
    .filter((transaction) => transaction.siteId === siteId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 8)
    .map((transaction) => {
      const material = database.materials.find((candidate) => candidate.id === transaction.materialId);
      return { ...transaction, materialName: transaction.materialName ?? material?.name, unit: transaction.unit ?? material?.unit };
    });

  return {
    progress: progress
      ? { percentComplete: progress.percentComplete, stage: progress.stage, date: progress.date }
      : null,
    workers: database.workers.filter((worker) => worker.siteId === siteId && worker.active).length,
    attendanceToday: {
      present: attendance.filter((record) => record.status === 'present').length,
      half: attendance.filter((record) => record.status === 'half_day').length,
      marked: attendance.length,
    },
    movements,
    bookings: { count: siteBookings.length, value },
    collected,
    outstanding: round2(value - collected),
    recentBookings: siteBookings
      .map((booking) => bookingWithCollected(database, booking))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 5),
    recentPayments: sitePayments.filter(p => !p.reversed && !p.receiptDeleted).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
    lowStock: siteMaterials.filter((material) => material.stockQty <= material.reorderLevel),
  };
}

export async function dispatch(input: {
  method: string;
  path: string;
  body?: Record<string, unknown>;
  query?: Record<string, string>;
  token?: string;
}): Promise<unknown> {
  const database = await loadDb();
  const body = input.body || {};
  if (input.path === '/auth/login' && input.method === 'POST') {
    seedUsers(database);
    const user = database.users.find(
      (candidate) => candidate.email === body.email && candidate.password === body.password,
    );
    if (!user) throw new ApiError(401, 'Invalid email or password');
    await saveDb();
    return { token: `local:${user.id}`, user: publicUser(user) };
  }

  if (input.path === '/auth/me' && input.method === 'GET') {
    return { user: publicUser(userFromToken(database, input.token)) };
  }

  if (input.path === '/seed/demo' && input.method === 'POST') {
    seedUsers(database);
    if (database.sites.length === 0) {
      const owner = database.users.find((user) => user.role === 'owner');
      if (!owner) throw new ApiError(500, 'Demo owner could not be created');
      database.sites.push({
        id: 'demo-site-1',
        name: 'Demo Construction Site',
        location: 'Bengaluru',
        status: 'active',
        totalUnits: 48,
        createdBy: owner.id,
        createdAt: new Date().toISOString(),
      });
    }
    await saveDb();
    const siteId = database.sites.find(site => site.id === 'site-santora')?.id || database.sites[0].id;
    seedOperations(database, siteId);
    await saveDb();
    return { ok: true, message: 'Demo data created.' };
  }

  if (input.path === '/sites' && input.method === 'GET') {
    userFromToken(database, input.token);
    return { sites: [...database.sites] };
  }

  if (input.path === '/sites' && input.method === 'POST') {
    const user = userFromToken(database, input.token);
    const newSite: Site = {
      id: `site-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: String(body.name || 'New Site'),
      location: String(body.location || ''),
      status: (body.status as SiteStatus) || 'active',
      totalUnits: Number(body.totalUnits) || 0,
      createdBy: user.id,
      createdAt: new Date().toISOString(),
    };
    database.sites.push(newSite);
    await saveDb();
    return { site: newSite };
  }

  const siteIdMatch = input.path.match(/^\/sites\/([^/]+)$/);
  if (siteIdMatch && input.method === 'PATCH') {
    userFromToken(database, input.token);
    const site = database.sites.find((s) => s.id === siteIdMatch[1]);
    if (!site) throw new ApiError(404, 'Site not found');
    if (body.name !== undefined) site.name = String(body.name).trim();
    if (body.location !== undefined) site.location = String(body.location).trim();
    if (body.status !== undefined) site.status = body.status as SiteStatus;
    if (body.totalUnits !== undefined) site.totalUnits = Number(body.totalUnits) || 0;
    await saveDb();
    return { site };
  }

  if (siteIdMatch && input.method === 'DELETE') {
    userFromToken(database, input.token);
    const siteId = siteIdMatch[1];
    const siteIdx = database.sites.findIndex((s) => s.id === siteId);
    if (siteIdx === -1) throw new ApiError(404, 'Site not found');

    database.sites.splice(siteIdx, 1);

    // Cascade delete all data belonging to this site
    database.workers = (database.workers || []).filter((w) => w.siteId !== siteId);
    database.progress = (database.progress || []).filter((p) => p.siteId !== siteId);
    database.attendance = (database.attendance || []).filter((a) => a.siteId !== siteId);
    database.materials = (database.materials || []).filter((m) => m.siteId !== siteId);
    database.stockTx = (database.stockTx || []).filter((t) => t.siteId !== siteId);
    database.brokers = database.brokers.filter(b => b.siteId !== siteId);
    database.bookings = (database.bookings || []).filter((b) => b.siteId !== siteId);
    database.payments = (database.payments || []).filter((p) => p.siteId !== siteId);
    database.invoices = (database.invoices || []).filter((i) => i.siteId !== siteId);
    database.documents = (database.documents || []).filter((d) => d.siteId !== siteId);
    database.flatShopInventory = (database.flatShopInventory || []).filter((u) => u.siteId !== siteId);
    database.customers = (database.customers || []).filter((c) => c.siteId !== siteId);

    await saveDb();
    return { ok: true };
  }

  // Inventory (Flats & Shops) endpoints
  const siteInventoryMatch = input.path.match(/^\/sites\/([^/]+)\/inventory$/);
  if (siteInventoryMatch && input.method === 'GET') {
    userFromToken(database, input.token);
    const siteId = siteInventoryMatch[1];
    let list = database.flatShopInventory.filter((u) => u.siteId === siteId);

    const block = input.query?.block;
    if (block && block !== 'all') {
      list = list.filter((u) => u.block.toLowerCase() === block.toLowerCase());
    }

    const floor = input.query?.floor;
    if (floor && floor !== 'all') {
      list = list.filter((u) => u.floor.toLowerCase().includes(floor.toLowerCase()));
    }

    const isShop = input.query?.isShop;
    if (isShop !== undefined && isShop !== 'all') {
      const boolVal = isShop === 'true' || isShop === '1';
      list = list.filter((u) => Boolean(u.isShop) === boolVal);
    }

    const status = input.query?.status;
    if (status && status !== 'all') {
      list = list.filter((u) => u.status === status);
    }

    const search = (input.query?.search || '').toLowerCase().trim();
    if (search) {
      const cleanSearch = search.replace(/[\s\-_]/g, '');
      list = list.filter(
        (u) =>
          u.unitNo.toLowerCase().includes(search) ||
          u.unitNo.toLowerCase().replace(/[\s\-_]/g, '').includes(cleanSearch) ||
          u.block.toLowerCase().includes(search) ||
          u.floor.toLowerCase().includes(search) ||
          (u.detail && (u.detail.toLowerCase().includes(search) || u.detail.toLowerCase().replace(/[\s\-_]/g, '').includes(cleanSearch))) ||
          (u.east && u.east.toLowerCase().includes(search)) ||
          (u.west && u.west.toLowerCase().includes(search)) ||
          (u.north && u.north.toLowerCase().includes(search)) ||
          (u.south && u.south.toLowerCase().includes(search)),
      );
    }

    return { inventory: list };
  }

  if (siteInventoryMatch && input.method === 'POST') {
    userFromToken(database, input.token);
    const siteId = siteInventoryMatch[1];
    const unitNo = String(body.unitNo || 'Unit');
    const newUnit: FlatShopInventory = {
      id: `unit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      siteId,
      block: String(body.block || 'A'),
      floor: String(body.floor || 'Ground Floor'),
      detail: String(body.detail || ''),
      unitNo,
      plotAreaSqmt: Number(body.plotAreaSqmt) || 0,
      builtUpAreaSqmt: Number(body.builtUpAreaSqmt) || 0,
      reraCarpetAreaSqmt: Number(body.reraCarpetAreaSqmt) || 0,
      washBalconyAreaSqmt: Number(body.washBalconyAreaSqmt) || 0,
      openTerraceSqmt: Number(body.openTerraceSqmt) || 0,
      saleDeedAmount: Number(body.saleDeedAmount) || 0,
      east: String(body.east || ''),
      west: String(body.west || ''),
      north: String(body.north || ''),
      south: String(body.south || ''),
      isShop: Boolean(body.isShop),
      status: (body.status as any) || 'available',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    database.flatShopInventory.push(newUnit);
    const site = database.sites.find((s) => s.id === siteId);
    if (site) site.totalUnits = database.flatShopInventory.filter((u) => u.siteId === siteId).length;
    await saveDb();
    return { unit: newUnit };
  }

  const inventoryItemMatch = input.path.match(/^\/inventory\/([^/]+)$/);
  if (inventoryItemMatch && input.method === 'PATCH') {
    userFromToken(database, input.token);
    const id = inventoryItemMatch[1];
    const unit = database.flatShopInventory.find((u) => u.id === id);
    if (!unit) throw new ApiError(404, 'Unit not found');
    const previousRef = unit.unitNo;
    const priceChanged = body.saleDeedAmount !== undefined && Number(body.saleDeedAmount) !== unit.saleDeedAmount;
    if (body.saleDeedAmount !== undefined && (!Number.isFinite(body.saleDeedAmount) || Number(body.saleDeedAmount) < 0)) {
      throw new ApiError(400, 'Enter a valid sale deed amount');
    }
    Object.assign(unit, body, { updatedAt: new Date().toISOString() });
    if (priceChanged || previousRef !== unit.unitNo) syncUnitBookings(database, unit, previousRef, priceChanged);
    await saveDb();
    return { unit };
  }

  if (inventoryItemMatch && input.method === 'DELETE') {
    userFromToken(database, input.token);
    const id = inventoryItemMatch[1];
    const idx = database.flatShopInventory.findIndex((u) => u.id === id);
    if (idx !== -1) {
      const siteId = database.flatShopInventory[idx].siteId;
      database.flatShopInventory.splice(idx, 1);
      const site = database.sites.find((s) => s.id === siteId);
      if (site) site.totalUnits = database.flatShopInventory.filter((u) => u.siteId === siteId).length;
      await saveDb();
    }
    return { ok: true };
  }

  const siteImportInventoryMatch = input.path.match(/^\/sites\/([^/]+)\/import\/inventory$/);
  if (siteImportInventoryMatch && input.method === 'POST') {
    userFromToken(database, input.token);
    const siteId = siteImportInventoryMatch[1];
    const rows = (body.rows as FlatShopImportRow[]) || [];
    let count = 0;
    const errors: string[] = [];

    for (const r of rows) {
      const unitNo = (r.flatNo || r.detail || '').trim();
      if (!unitNo) continue;
      const existing = database.flatShopInventory.find(
        (u) => u.siteId === siteId && u.unitNo.toLowerCase() === unitNo.toLowerCase(),
      );
      if (existing) {
        existing.block = r.block || existing.block;
        existing.floor = r.floor || existing.floor;
        existing.detail = r.detail || existing.detail;
        existing.plotAreaSqmt = r.plotAreaSqmt ?? existing.plotAreaSqmt;
        existing.builtUpAreaSqmt = r.builtUpAreaSqmt ?? existing.builtUpAreaSqmt;
        existing.reraCarpetAreaSqmt = r.reraCarpetAreaSqmt ?? existing.reraCarpetAreaSqmt;
        existing.washBalconyAreaSqmt = r.washBalconyAreaSqmt ?? existing.washBalconyAreaSqmt;
        existing.openTerraceSqmt = r.openTerraceSqmt ?? existing.openTerraceSqmt;
        if (r.saleDeedAmount != null && r.saleDeedAmount !== existing.saleDeedAmount) {
          existing.saleDeedAmount = r.saleDeedAmount;
          syncUnitBookings(database, existing, existing.unitNo, true);
        }
        existing.east = r.east || existing.east;
        existing.west = r.west || existing.west;
        existing.north = r.north || existing.north;
        existing.south = r.south || existing.south;
        existing.isShop = r.isShop ?? existing.isShop;
        existing.updatedAt = new Date().toISOString();
      } else {
        database.flatShopInventory.push({
          id: `${siteId}-${unitNo.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9-]/g, '')}`,
          siteId,
          block: r.block || 'A',
          floor: r.floor || '',
          detail: r.detail || '',
          unitNo,
          plotAreaSqmt: r.plotAreaSqmt || 0,
          builtUpAreaSqmt: r.builtUpAreaSqmt || 0,
          reraCarpetAreaSqmt: r.reraCarpetAreaSqmt || 0,
          washBalconyAreaSqmt: r.washBalconyAreaSqmt || 0,
          openTerraceSqmt: r.openTerraceSqmt || 0,
          saleDeedAmount: r.saleDeedAmount || 0,
          east: r.east || '',
          west: r.west || '',
          north: r.north || '',
          south: r.south || '',
          isShop: Boolean(r.isShop),
          status: 'available',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
      count++;
    }

    const site = database.sites.find((s) => s.id === siteId);
    if (site) {
      site.totalUnits = database.flatShopInventory.filter((u) => u.siteId === siteId).length;
    }

    await saveDb();
    return { ok: true, count, errors };
  }

  if (input.path === '/receipt-serial' && input.method === 'POST') {
    userFromToken(database, input.token);
    const serial = nextSerial(database, String(body.scope));
    await saveDb();
    return { serial };
  }

  const siteBookingsMatch = input.path.match(/^\/sites\/([^/]+)\/bookings$/);
  if (siteBookingsMatch && input.method === 'GET') {
    userFromToken(database, input.token);
    const siteId = siteBookingsMatch[1];
    if (!database.sites.some((site) => site.id === siteId)) {
      throw new ApiError(404, 'Site not found');
    }
    const bookings = database.bookings
      .filter((booking) => booking.siteId === siteId)
      .map((booking) => bookingWithCollected(database, booking))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { bookings };
  }

  if (siteBookingsMatch && input.method === 'POST') {
    const user = userFromToken(database, input.token);
    const siteId = siteBookingsMatch[1];
    const unitRef = String(body.unitRef || '').trim();
    const newBooking: Omit<Booking, 'collected'> = {
      id: `booking-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      siteId,
      buyerName: String(body.buyerName || ''),
      buyerPhone: String(body.buyerPhone || ''),
      unitRef,
      amount: Number(body.amount) || 0,
      tokenAmount: Number(body.tokenAmount) || 0,
      paymentPlan: body.paymentPlan ? String(body.paymentPlan) : 'general',
      status: (body.status as BookingStatus) || 'booked',
      jointBuyers: Array.isArray(body.jointBuyers) ? (body.jointBuyers as Booking['jointBuyers']) : undefined,
      createdBy: user.id,
      createdAt: new Date().toISOString(),
    };
    database.bookings.push(newBooking);
    let createdPayment: Payment | undefined;
    const tokenPayment = (body as any).tokenPayment as { date?: string; bankName?: string; refNo?: string; note?: string } | undefined;
    if (tokenPayment && newBooking.tokenAmount > 0) {
      createdPayment = {
        receiptSerial: nextSerial(database),
        id: `token-${newBooking.id}`,
        siteId,
        bookingId: newBooking.id,
        amount: newBooking.tokenAmount,
        mode: 'bank',
        note: tokenPayment.note || 'Booking token',
        date: tokenPayment.date || todayStr(),
        bankName: tokenPayment.bankName || undefined,
        refNo: tokenPayment.refNo || undefined,
        createdAt: newBooking.createdAt,
      };
      database.payments.push(createdPayment);
    } else if (!body.skipTokenRecord) {
      recordToken(database, newBooking);
    }

    // Sync unit status in inventory
    if (unitRef) {
      const unit = database.flatShopInventory.find(
        (u) => u.siteId === siteId && u.unitNo.toLowerCase() === unitRef.toLowerCase(),
      );
      if (unit) {
        unit.status = 'booked';
        unit.updatedAt = new Date().toISOString();
      }
    }

    let linkedCustomer: Customer | undefined;
    const contact = (body as any).contact as
      | { email?: string; pan?: string; address?: string; brokerId?: string; brokerName?: string; notes?: string; convertingLeadId?: string }
      | undefined;
    if (contact) {
      database.customers = database.customers || [];
      if (contact.convertingLeadId) {
        linkedCustomer = database.customers.find((c) => c.id === contact.convertingLeadId);
      }
      if (!linkedCustomer) {
        linkedCustomer = linkBookingCustomer(database, newBooking);
      }
      if (linkedCustomer) {
        linkedCustomer.name = newBooking.buyerName;
        linkedCustomer.phone = newBooking.buyerPhone;
        if (unitRef) linkedCustomer.unitRef = unitRef;
        if (contact.email !== undefined) linkedCustomer.email = String(contact.email).trim() || undefined;
        if (contact.pan !== undefined) linkedCustomer.pan = String(contact.pan).trim().toUpperCase() || undefined;
        if (contact.address !== undefined) linkedCustomer.address = String(contact.address).trim() || undefined;
        if (contact.notes !== undefined) linkedCustomer.notes = String(contact.notes).trim() || undefined;
        if (newBooking.jointBuyers) linkedCustomer.jointBuyers = newBooking.jointBuyers;
        if (contact.brokerId !== undefined || contact.brokerName !== undefined) {
          const nextId = String(contact.brokerId || '').trim();
          const nextName = String(contact.brokerName || '').trim();
          if (nextId !== (linkedCustomer.brokerId || '') || nextName !== (linkedCustomer.brokerName || '')) {
            linkedCustomer.brokerAssignedAt = new Date().toISOString();
          }
          linkedCustomer.brokerId = nextId || undefined;
          linkedCustomer.brokerName = nextName || undefined;
        }
        linkedCustomer.inquiryStage = 'Converted';
        linkedCustomer.updatedAt = new Date().toISOString();
        syncLocalCustomerBroker(database, siteId, linkedCustomer, newBooking);
      }
    } else {
      linkedCustomer = linkBookingCustomer(database, newBooking);
    }

    await saveDb();
    return {
      booking: bookingWithCollected(database, newBooking),
      ...(createdPayment ? { payment: createdPayment } : {}),
      ...(linkedCustomer ? { customer: linkedCustomer } : {}),
    };
  }

  const bookingIdMatch = input.path.match(/^\/bookings\/([^/]+)$/);
  if (bookingIdMatch && input.method === 'PATCH') {
    userFromToken(database, input.token);
    const booking = database.bookings.find(b => b.id === bookingIdMatch[1]);
    if (!booking) throw new ApiError(404, 'Booking not found');
    Object.assign(booking, body);
    await saveDb();
    return { booking: bookingWithCollected(database, booking) };
  }
  if (bookingIdMatch && input.method === 'DELETE') {
    userFromToken(database, input.token);
    const bookingId = bookingIdMatch[1];
    const b = database.bookings.find((item) => item.id === bookingId);
    if (b && b.unitRef) {
      const unit = database.flatShopInventory.find(
        (u) => u.siteId === b.siteId && u.unitNo.toLowerCase() === b.unitRef.toLowerCase(),
      );
      if (unit) {
        unit.status = 'available';
        unit.updatedAt = new Date().toISOString();
      }
    }
    database.bookings = database.bookings.filter((item) => item.id !== bookingId);
    database.payments = database.payments.filter((p) => p.bookingId !== bookingId);
    database.invoices = database.invoices.filter((inv) => inv.bookingId !== bookingId);
    await saveDb();
    return { ok: true };
  }

  const siteImportBookingsMatch = input.path.match(/^\/sites\/([^/]+)\/import\/bookings$/);
  if (siteImportBookingsMatch && input.method === 'POST') {
    const user = userFromToken(database, input.token);
    const siteId = siteImportBookingsMatch[1];
    const rows = (body.rows as any[]) || [];
    const created: Array<{ id: string; buyerName: string; unitRef: string; amount: number }> = [];
    const errors: string[] = [];

    for (const r of rows) {
      if (!r.buyerName || !r.amount) continue;
      const b: Omit<Booking, 'collected'> = {
        id: `booking-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        siteId,
        buyerName: String(r.buyerName),
        buyerPhone: String(r.buyerPhone || ''),
        unitRef: String(r.unitRef || ''),
        amount: Number(r.amount) || 0,
        tokenAmount: Number(r.tokenAmount) || 0,
        status: (r.status as BookingStatus) || 'booked',
        createdBy: user.id,
        createdAt: new Date().toISOString(),
      };
      database.bookings.push(b);
      recordToken(database, b);
      if (b.unitRef) {
        const unit = database.flatShopInventory.find(
          (u) => u.siteId === siteId && u.unitNo.toLowerCase() === b.unitRef.toLowerCase(),
        );
        if (unit) {
          unit.status = 'booked';
          unit.updatedAt = new Date().toISOString();
        }
      }
      linkBookingCustomer(database, b);
      created.push({ id: b.id, buyerName: b.buyerName, unitRef: b.unitRef, amount: b.amount });
    }
    await saveDb();
    return { ok: true, created, errors };
  }

  const action = input.path.match(/^\/payments\/([^/]+)\/(reverse|receipt)$/);
  if (action && ((action[2] === 'reverse' && input.method === 'POST') || (action[2] === 'receipt' && input.method === 'DELETE'))) {
    userFromToken(database, input.token);
    const payment = database.payments.find(p => p.id === action[1]);
    if (!payment) throw new ApiError(404, 'Payment not found');
    if (action[2] === 'reverse') payment.reversed = true;
    else payment.receiptDeleted = true;
    await saveDb();
    return { ok: true };
  }

  const bookingPaymentMatch = input.path.match(/^\/bookings\/([^/]+)\/payments$/);
  if (bookingPaymentMatch && input.method === 'GET') {
    userFromToken(database, input.token);
    const bookingId = bookingPaymentMatch[1];
    const payments = database.payments
      .filter((p) => p.bookingId === bookingId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { payments };
  }

  if (bookingPaymentMatch && input.method === 'POST') {
    userFromToken(database, input.token);
    const bookingId = bookingPaymentMatch[1];
    const booking = database.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new ApiError(404, 'Booking not found');
    const amt = Number(body.amount) || 0;
    if (!Number.isFinite(amt) || amt <= 0) {
      throw new ApiError(400, 'Payment amount must be greater than 0');
    }
    const matchedUnit = booking.unitRef
      ? database.flatShopInventory.find(
          (u) => u.siteId === booking.siteId && u.unitNo.toLowerCase() === booking.unitRef.trim().toLowerCase(),
        )
      : undefined;
    const totalSaleDeedValue =
      matchedUnit?.saleDeedAmount && matchedUnit.saleDeedAmount > 0
        ? matchedUnit.saleDeedAmount
        : booking.amount || 0;
    if (totalSaleDeedValue > 0) {
      const alreadyCollected = database.payments
        .filter((p) => p.bookingId === bookingId && !p.reversed)
        .reduce((s, p) => s + (p.amount || 0), 0);
      if (alreadyCollected + amt > totalSaleDeedValue) {
        const remaining = Math.max(0, totalSaleDeedValue - alreadyCollected);
        throw new ApiError(
          400,
          `Payment exceeds total sale deed value (₹${totalSaleDeedValue.toLocaleString('en-IN')}). Remaining balance is ₹${remaining.toLocaleString('en-IN')}.`,
        );
      }
    }
    const newPayment: Payment = {
      receiptSerial: body.receiptSerial != null ? Number(body.receiptSerial) : nextSerial(database),
      id: `payment-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      siteId: booking.siteId,
      bookingId,
      amount: Number(body.amount) || 0,
      mode: (body.mode as PaymentMode) || 'upi',
      note: String(body.note || ''),
      date: String(body.date || todayStr()),
      chequeDate: body.chequeDate ? String(body.chequeDate) : undefined,
      bankName: body.bankName ? String(body.bankName).trim() : undefined,
      bankBranch: body.bankBranch ? String(body.bankBranch).trim() : undefined,
      refNo: body.refNo ? String(body.refNo).trim() : undefined,
      createdAt: new Date().toISOString(),
    };
    database.payments.push(newPayment);
    await saveDb();
    return { payment: newPayment };
  }

  const sitePaymentsMatch = input.path.match(/^\/sites\/([^/]+)\/payments$/);
  if (sitePaymentsMatch && input.method === 'GET') {
    userFromToken(database, input.token);
    const siteId = sitePaymentsMatch[1];
    const payments = (database.payments || [])
      .filter((p) => p.siteId === siteId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { payments };
  }

  const siteInvoicesMatch = input.path.match(/^\/sites\/([^/]+)\/invoices$/);
  if (siteInvoicesMatch && input.method === 'GET') {
    userFromToken(database, input.token);
    const siteId = siteInvoicesMatch[1];
    if (!database.sites.some((site) => site.id === siteId)) {
      throw new ApiError(404, 'Site not found');
    }
    const invoices = database.invoices
      .filter((invoice) => invoice.siteId === siteId)
      .sort((a, b) => b.date.localeCompare(a.date));
    return { invoices };
  }

  if (siteInvoicesMatch && input.method === 'POST') {
    userFromToken(database, input.token);
    const siteId = siteInvoicesMatch[1];
    const bookingId = String(body.bookingId || '');
    const booking = database.bookings.find((b) => b.id === bookingId);
    if (!booking) throw new ApiError(404, 'Booking not found');
    const taxPercent = Number(body.taxPercent) || 0;
    const subtotal = booking.amount;
    const total = round2(subtotal * (1 + taxPercent / 100));
    const invCount = database.invoices.filter((i) => i.siteId === siteId).length + 1;
    const num = `INV-${new Date().getFullYear()}-${String(invCount).padStart(3, '0')}`;
    const newInvoice: Invoice = {
      id: `invoice-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      siteId,
      bookingId,
      number: num,
      date: todayStr(),
      lineItems: [{ description: `Unit Booking: ${booking.unitRef}`, qty: 1, rate: subtotal, amount: subtotal }],
      taxPercent,
      subtotal,
      total,
      amountInWords: amountInWords(total),
    };
    database.invoices.push(newInvoice);
    await saveDb();
    return { invoice: newInvoice };
  }

function syncLocalCustomerBroker(database: DB, siteId: string, customer: Customer, booking?: Omit<Booking, 'collected'>) {
  const siteBrokers = (database.brokers || []).filter((b) => b.siteId === siteId);
  if (!siteBrokers.length) return;
  const brokerId = (customer.brokerId || '').trim();
  const brokerName = (customer.brokerName || '').trim().toLowerCase();
  const targetBroker = siteBrokers.find(
    (b) => b.id === brokerId || (brokerName && b.name.trim().toLowerCase() === brokerName),
  );

  for (const b of siteBrokers) {
    if (targetBroker && b.id === targetBroker.id) continue;
    b.leads = (b.leads || []).filter((l) => !(l.id === customer.id && !l.deal));
  }

  if (!targetBroker) return;
  const hasActiveBooking = booking && booking.status !== 'cancelled';
  const stage: Broker['leads'][number]['stage'] = hasActiveBooking
    ? 'Won'
    : customer.inquiryStage === 'Lost'
      ? 'Lost'
      : customer.inquiryStage === 'Site visit'
        ? 'Visited'
        : customer.inquiryStage === 'Converted'
          ? 'Won'
          : 'New';

  const rate = targetBroker.rate || 1;
  const deal = hasActiveBooking
    ? {
        bookingId: booking.id,
        unit: booking.unitRef || customer.unitRef || '',
        date: todayStr(),
        amount: booking.amount || 0,
        rate,
        commission: commissionFor(booking.amount || 0, rate),
      }
    : undefined;

  const existingIdx = (targetBroker.leads || []).findIndex(
    (l) => l.id === customer.id || (deal && l.deal?.bookingId === deal.bookingId),
  );
  if (existingIdx >= 0) {
    const prev = targetBroker.leads[existingIdx];
    targetBroker.leads[existingIdx] = {
      ...prev,
      name: customer.name || prev.name,
      phone: customer.phone || prev.phone || '',
      interest: customer.interest || customer.unitRef || prev.interest || '',
      stage: prev.deal && !deal ? prev.stage : stage,
      ...(deal ? { deal } : {}),
    };
  } else {
    targetBroker.leads = targetBroker.leads || [];
    targetBroker.leads.push({
      id: customer.id,
      name: customer.name,
      phone: customer.phone || '',
      interest: customer.interest || customer.unitRef || '',
      date: todayStr(),
      stage,
      ...(deal ? { deal } : {}),
    });
  }
}

function expireLocalLeadBrokers(database: DB, siteId?: string): boolean {
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
  let changed = false;
  for (const c of database.customers || []) {
    if (siteId && c.siteId !== siteId) continue;
    if (!c.brokerId && !c.brokerName) continue;
    if (c.inquiryStage === 'Converted') continue;
    const hasBooking = database.bookings.some(
      (b) => b.siteId === c.siteId && b.status !== 'cancelled' && isBookingContact(c, b),
    );
    if (hasBooking) continue;
    const refStr = c.brokerAssignedAt || c.createdAt;
    const refDate = refStr ? new Date(refStr) : null;
    if (!refDate || Number.isNaN(refDate.getTime()) || refDate > oneMonthAgo) continue;
    c.brokerId = '';
    c.brokerName = '';
    c.brokerAssignedAt = '';
    syncLocalCustomerBroker(database, c.siteId, c);
    changed = true;
  }
  return changed;
}

  // customers (CRUD)
  const siteCustomersMatch = input.path.match(/^\/sites\/([^/]+)\/customers$/);
  if (siteCustomersMatch && input.method === 'GET') {
    userFromToken(database, input.token);
    const siteId = siteCustomersMatch[1];
    if (expireLocalLeadBrokers(database, siteId)) {
      await saveDb();
    }
    const customers = (database.customers || [])
      .filter((c) => c.siteId === siteId)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    return { customers };
  }

  if (siteCustomersMatch && input.method === 'POST') {
    userFromToken(database, input.token);
    const siteId = siteCustomersMatch[1];
    if (!body.name) throw new ApiError(400, 'Customer name is required');
    const brokerId = body.brokerId ? String(body.brokerId) : '';
    const brokerName = body.brokerName ? String(body.brokerName) : '';
    const newCustomer: Customer = {
      inquirySource: String(body.inquirySource || ''), sourceDetail: String(body.sourceDetail || ''),
      interest: String(body.interest || ''), inquiryStage: String(body.inquiryStage || ''), budget: Number(body.budget) || 0,
      id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      siteId,
      name: String(body.name).trim(),
      phone: String(body.phone || '').trim(),
      email: body.email ? String(body.email).trim() : undefined,
      pan: body.pan ? String(body.pan).trim().toUpperCase() : undefined,
      age: body.age ? String(body.age).trim() : undefined,
      occupation: body.occupation ? String(body.occupation).trim() : undefined,
      address: body.address ? String(body.address).trim() : undefined,
      unitRef: body.unitRef ? String(body.unitRef).trim() : undefined,
      notes: body.notes ? String(body.notes).trim() : undefined,
      brokerId: brokerId || undefined,
      brokerName: brokerName || undefined,
      brokerAssignedAt: (brokerId || brokerName) ? new Date().toISOString() : undefined,
      createdAt: new Date().toISOString(),
    };
    database.customers = database.customers || [];
    database.customers.push(newCustomer);
    syncLocalCustomerBroker(database, siteId, newCustomer);
    await saveDb();
    return { customer: newCustomer };
  }

  const contactPath = input.path.match(/^\/(?:sites\/[^/]+\/)?bookings\/([^/]+)\/contact$/);
  const contactBooking = contactPath && database.bookings.find(b => b.id === contactPath[1]);
  const customerIdMatch = input.path.match(/^\/(?:sites\/[^/]+\/)?customers\/([^/]+)$/);
  if ((customerIdMatch || contactPath) && (input.method === 'PATCH' || input.method === 'PUT' || input.method === 'POST')) {
    userFromToken(database, input.token);
    if (contactPath && !contactBooking) throw new ApiError(404, 'Booking not found');
    let customer = customerIdMatch ? database.customers.find(c => c.id === customerIdMatch[1]) : undefined;
    if (contactBooking) {
      customer = linkBookingCustomer(database, contactBooking);
      contactBooking.buyerName = String(body.name).trim();
      if ((body as any).nameEnglish !== undefined) contactBooking.buyerNameEnglish = String((body as any).nameEnglish).trim();
      contactBooking.buyerPhone = String(body.phone || '').trim();
      if ((body as any).jointBuyers !== undefined) contactBooking.jointBuyers = (body as any).jointBuyers;
      if ((body as any).unitRef !== undefined) contactBooking.unitRef = String((body as any).unitRef).trim();
      if ((body as any).panProof !== undefined) contactBooking.panProof = (body as any).panProof;
      if ((body as any).aadhaarProof !== undefined) contactBooking.aadhaarProof = (body as any).aadhaarProof;
      if ((body as any).proofs !== undefined) contactBooking.proofs = (body as any).proofs;
      if ((body as any).agreementNo !== undefined) (contactBooking as any).agreementNo = String((body as any).agreementNo).trim();
      if ((body as any).agreementDate !== undefined) (contactBooking as any).agreementDate = String((body as any).agreementDate).trim();
    }
    if (!customer) throw new ApiError(404, 'Customer not found');
    if (body.name !== undefined) customer.name = String(body.name).trim();
    if (body.nameGujarati !== undefined) customer.nameGujarati = String(body.nameGujarati).trim();
    if (body.nameEnglish !== undefined) customer.nameEnglish = String(body.nameEnglish).trim();
    if (body.phone !== undefined) customer.phone = String(body.phone).trim();
    if (body.email !== undefined) customer.email = String(body.email).trim() || undefined;
    if (body.pan !== undefined) customer.pan = String(body.pan).trim().toUpperCase() || undefined;
    if (body.age !== undefined) customer.age = String(body.age).trim() || undefined;
    if (body.occupation !== undefined) customer.occupation = String(body.occupation).trim() || undefined;
    if (body.religion !== undefined) customer.religion = String(body.religion).trim() || undefined;
    if (body.address !== undefined) customer.address = String(body.address).trim() || undefined;
    if (body.unitRef !== undefined) customer.unitRef = String(body.unitRef).trim() || undefined;
    if (body.notes !== undefined) customer.notes = String(body.notes).trim() || undefined;
    if (body.brokerId !== undefined || body.brokerName !== undefined) {
      const nextId = body.brokerId !== undefined ? String(body.brokerId || '').trim() : (customer.brokerId || '');
      const nextName = body.brokerName !== undefined ? String(body.brokerName || '').trim() : (customer.brokerName || '');
      if (!nextId && !nextName) {
        customer.brokerAssignedAt = undefined;
      } else if (nextId !== (customer.brokerId || '') || nextName !== (customer.brokerName || '')) {
        customer.brokerAssignedAt = new Date().toISOString();
      }
      customer.brokerId = nextId || undefined;
      customer.brokerName = nextName || undefined;
    }
    if ((body as any).jointBuyers !== undefined) customer.jointBuyers = (body as any).jointBuyers;
    if ((body as any).panProof !== undefined) customer.panProof = (body as any).panProof;
    if ((body as any).aadhaarProof !== undefined) customer.aadhaarProof = (body as any).aadhaarProof;
    if ((body as any).proofs !== undefined) customer.proofs = (body as any).proofs;
    if ((body as any).agreementNo !== undefined) (customer as any).agreementNo = String((body as any).agreementNo).trim();
    if ((body as any).agreementDate !== undefined) (customer as any).agreementDate = String((body as any).agreementDate).trim();
    for (const key of ['inquirySource', 'sourceDetail', 'interest', 'inquiryStage'] as const) {
      if (body[key] !== undefined) customer[key] = String(body[key]).trim();
    }
    if (body.budget !== undefined) customer.budget = Number(body.budget) || 0;
    customer.updatedAt = new Date().toISOString();
    const linkedBooking = contactBooking || (customer.unitRef
      ? database.bookings.find((b) => b.siteId === customer!.siteId && b.unitRef === customer!.unitRef && b.status !== 'cancelled')
      : undefined);
    syncLocalCustomerBroker(database, customer.siteId, customer, linkedBooking);
    await saveDb();
    return { customer, booking: contactBooking ? bookingWithCollected(database, contactBooking) : undefined };
  }

  if (customerIdMatch && input.method === 'DELETE') {
    userFromToken(database, input.token);
    const customerId = customerIdMatch[1];
    const existing = (database.customers || []).find((c) => c.id === customerId);
    database.customers = (database.customers || []).filter((c) => c.id !== customerId);
    if (existing) {
      existing.brokerId = '';
      existing.brokerName = '';
      syncLocalCustomerBroker(database, existing.siteId, existing);
    }
    await saveDb();
    return { ok: true };
  }

  const createdAt = new Date().toISOString();
  const newId = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
  const commit = async <T,>(result: T) => { await saveDb(); return result; };
  const partnerRoute = input.path.match(/^\/(?:sites\/([^/]+)\/)?(brokers|monthly-report)$/);
  if (partnerRoute) {
    userFromToken(database, input.token);
    const siteId = partnerRoute[1] || database.sites[0]?.id;
    const site = database.sites.find(s => s.id === siteId) || database.sites[0];
    if (!site) throw new ApiError(404, 'Site not found');
    if (partnerRoute[2] === 'monthly-report' && input.method === 'GET') {
      const fromDate = input.query?.fromDate || '';
      const toDate = input.query?.toDate || '';
      const month = input.query?.month || todayStr().slice(0, 7);
      return projectReport(database, site, month, fromDate, toDate);
    }
    const brokers = database.brokers.filter(b => b.siteId === site.id);
    if (input.method === 'GET') {
      if (expireLocalLeadBrokers(database, site.id)) await saveDb();
      return { brokers: database.brokers.filter(b => b.siteId === site.id) };
    }
    if (partnerRoute[2] !== 'brokers' || input.method !== 'POST') throw new ApiError(405, 'Unsupported action');
    const action = body as BrokerAction;
    const broker = brokers.find(b => b.id === action.brokerId);
    if (!broker && !(action.kind === 'profile' && !action.brokerId)) throw new ApiError(404, 'Broker not found');
    const date = todayStr();
    if (action.kind === 'profile') {
      if (!action.name.trim() || mobileError(action.phone) || !Number.isFinite(action.rate) || action.rate < 0 || action.rate > 100) throw new ApiError(400, 'Check the name, mobile number and commission rate (0–100%).');
      const profile = { name: action.name.trim(), firm: action.firm.trim(), phone: action.phone.trim(), rate: action.rate };
      if (broker) Object.assign(broker, profile);
      else database.brokers.push({ id: newId(), siteId: site.id, ...profile, active: true, leads: [], payouts: [] });
    } else if (broker) {
      if (action.kind === 'deleteBroker') database.brokers = database.brokers.filter(b => b.id !== broker.id);
      else if (action.kind === 'deletePayout') broker.payouts = broker.payouts.filter(p => p.id !== action.payoutId);
      else if (action.kind === 'deleteLead' || action.kind === 'unlinkDeal') {
        const lead = broker.leads.find(l => l.id === action.leadId);
        if (!lead) throw new ApiError(404, 'Lead not found.');
        if (lead.deal && brokerTotals(broker).due < commissionFor(lead.deal.amount, lead.deal.rate)) throw new ApiError(400, 'Removing this deal would leave payouts above earned commission. Review the payout records first.');
        if (action.kind === 'deleteLead') broker.leads = broker.leads.filter(l => l !== lead);
        else { delete lead.deal; lead.stage = 'New'; }
      }
      else if (action.kind === 'toggle') broker.active = !broker.active;
      else if (action.kind === 'pay') {
        if (!Number.isFinite(action.amount) || action.amount <= 0 || round2(action.amount) !== action.amount || action.amount > brokerTotals(broker).due) throw new ApiError(400, 'Enter an amount within the unpaid commission balance.');
        broker.payouts.push({ id: newId(), date, amount: action.amount, reference: action.reference.trim() });
      } else if (!broker.active) throw new ApiError(400, 'Activate this broker to manage leads.');
      else if (action.kind === 'lead') {
        if (!action.name.trim() || mobileError(action.phone)) throw new ApiError(400, 'Check the lead name and mobile number.');
        broker.leads.push({ id: newId(), date, name: action.name.trim(), phone: action.phone.trim(), interest: action.interest.trim(), stage: 'New' });
      } else {
        const lead = broker.leads.find(l => l.id === action.leadId);
        if (!lead || lead.deal) throw new ApiError(400, 'This lead cannot be changed.');
        if (action.kind === 'stage') {
          if (!['New', 'Visited', 'Lost'].includes(action.stage)) throw new ApiError(400, 'Invalid lead stage.');
          lead.stage = action.stage;
        }
        else if (action.kind === 'convert') {
          const booking = database.bookings.find(b => b.id === action.bookingId && b.siteId === site.id && b.status !== 'cancelled');
          if (!booking || brokers.some(b => b.leads.some(l => l.deal?.bookingId === booking.id))) throw new ApiError(400, 'Choose an active booking that has not been attributed to a broker.');
          lead.deal = { date, bookingId: booking.id, unit: booking.unitRef, amount: booking.amount, rate: broker.rate, commission: commissionFor(booking.amount, broker.rate) };
          lead.stage = 'Won';
        }
      }
    }
    return commit({ brokers: database.brokers.filter(b => b.siteId === site.id) });
  }

  if (input.path === '/workers' && input.method === 'POST') {
    userFromToken(database, input.token);
    const worker: Worker = { id: newId(), siteId: String(body.siteId), name: String(body.name), trade: String(body.trade), phone: String(body.phone || ''), dailyWage: Number(body.dailyWage), active: true };
    database.workers.push(worker);
    return commit({ worker });
  }
  const workerPath = input.path.match(/^\/workers\/([^/]+)$/);
  if (workerPath) {
    userFromToken(database, input.token);
    const worker = database.workers.find(w => w.id === workerPath[1]);
    if (!worker) throw new ApiError(404, 'Worker not found');
    if (input.method === 'PATCH') {
      Object.assign(worker, body, { id: worker.id });
      return commit({ worker });
    }
    if (input.method === 'DELETE') {
      database.workers = database.workers.filter(w => w !== worker);
      database.attendance = database.attendance.filter(a => a.workerId !== worker.id);
      return commit({ ok: true });
    }
  }
  const operation = input.path.match(/^\/sites\/([^/]+)\/(progress|attendance|attendance\/bulk|materials|documents)$/);
  if (operation && input.method === 'POST') {
    userFromToken(database, input.token);
    const [, siteId, kind] = operation;
    const id = newId();
    if (kind === 'progress') {
      const b = body as any;
      const b64 = typeof b.mediaBase64 === 'string' ? b.mediaBase64 : '';
      const mediaUri: string | null = b64
        ? `data:${b.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'};base64,${b64.includes(',') ? b64.split(',')[1] : b64}`
        : (typeof b.mediaUri === 'string' ? b.mediaUri : null);
      const mediaType: 'image' | 'video' | null = b.mediaType === 'video' ? 'video' : (b.mediaType === 'image' || b64 ? 'image' : null);
      const entry: ProgressEntry = {
        id,
        siteId,
        createdAt,
        stage: String(b.stage || ''),
        date: String(b.date || ''),
        notes: String(b.notes || ''),
        percentComplete: Number(b.percentComplete) || 0,
        mediaUri,
        mediaType,
        location: b.location || null,
      };
      database.progress.push(entry);
      return commit({ entry });
    }
    if (kind.startsWith('attendance')) {
      const workers = database.workers.filter(w => w.siteId === siteId && (kind === 'attendance/bulk' ? w.active : w.id === body.workerId && (w.active || database.attendance.some(a => a.workerId === w.id && a.date === body.date))));
      const date = String(body.date);
      for (const worker of workers) {
        const record = database.attendance.find(a => a.siteId === siteId && a.date === date && a.workerId === worker.id);
        const status = body.status as AttendanceStatus;
        if (record) record.status = status;
        else database.attendance.push({ id: newId(), workerId: worker.id, siteId, date, status });
      }
      return commit({ ok: true, count: workers.length });
    }
    if (kind === 'materials') {
      const material = { id, siteId, name: String(body.name), unit: String(body.unit), rate: Number(body.rate), stockQty: Number(body.stockQty), reorderLevel: Number(body.reorderLevel) };
      if ([material.stockQty, material.rate, material.reorderLevel].some(n => !Number.isFinite(n) || n < 0)) throw new ApiError(400, 'Enter valid non-negative quantities and rate.');
      database.materials.push(material);
      database.stockTx.push({
        id: newId(), siteId, materialId: id, materialName: material.name, unit: material.unit,
        type: 'inward', qty: material.stockQty, note: 'Opening stock / addition', createdAt
      });
      return commit({ material });
    }
    const document = { id, siteId, createdAt, title: String(body.title), category: String(body.category), mimeType: String(body.mimeType), size: Number(body.size) };
    await storeFile(id, String(body.base64));
    database.documents.push(document);
    try { return await commit({ document }); }
    catch (error) {
      database.documents = database.documents.filter(d => d.id !== id);
      await removeFile(id);
      throw error;
    }
  }
  const materialPath = input.path.match(/^\/materials\/([^/]+)(\/move)?$/);
  if (materialPath) {
    userFromToken(database, input.token);
    const material = database.materials.find(m => m.id === materialPath[1]);
    if (!material) throw new ApiError(404, 'Material not found');
    if (materialPath[2] && input.method === 'POST') {
      const qty = Number(body.qty);
      const type = body.type as StockTx['type'];
      if (!Number.isFinite(qty) || qty < 0 || !['issue', 'adjust', 'inward'].includes(type) || (type === 'issue' && qty > material.stockQty)) throw new ApiError(400, 'Invalid stock movement');
      material.stockQty = type === 'adjust' ? qty : material.stockQty + (type === 'issue' ? -qty : qty);
      database.stockTx.push({ id: newId(), siteId: material.siteId, materialId: material.id, materialName: material.name, unit: material.unit, createdAt, qty, type, note: String(body.note || '') });
      return commit({ material });
    }
    if (input.method === 'PATCH') {
      Object.assign(material, body, { id: material.id });
      return commit({ material });
    }
    if (input.method === 'DELETE') {
      for (const tx of database.stockTx.filter(t => t.materialId === material.id)) {
        tx.materialName ??= material.name;
        tx.unit ??= material.unit;
      }
      database.materials = database.materials.filter(m => m !== material);
      return commit({ ok: true });
    }
  }
  const filePath = input.path.match(/^\/documents\/([^/]+)(\/download)?$/);
  if (filePath) {
    userFromToken(database, input.token);
    const document = database.documents.find(d => d.id === filePath[1]);
    if (!document) throw new ApiError(404, 'File not found');
    if (filePath[2] && input.method === 'GET') return { ...document, base64: document.base64 ?? await readFile(document.id) };
    if (input.method === 'DELETE') {
      database.documents = database.documents.filter(d => d !== document);
      await saveDb();
      if (document.base64 === undefined) await removeFile(document.id);
      return { ok: true };
    }
  }

  if (input.path === '/workers' && input.method === 'GET') {
    userFromToken(database, input.token);
    const siteId = input.query?.siteId;
    const activeOnly = input.query?.activeOnly === '1';
    const workers = database.workers.filter(
      (worker) =>
        (!siteId || worker.siteId === siteId) &&
        (!activeOnly || worker.active),
    );
    return { workers };
  }

  const progressRecord = input.path.match(/^\/sites\/([^/]+)\/progress\/([^/]+)$/);
  if (progressRecord && (input.method === 'PATCH' || input.method === 'DELETE')) {
    userFromToken(database, input.token);
    const entry = database.progress.find(e => e.siteId === progressRecord[1] && e.id === progressRecord[2]);
    if (!entry) throw new ApiError(404, 'Progress entry not found');
    if (input.method === 'DELETE') database.progress = database.progress.filter(e => e !== entry);
    else {
      const percent = Number(body.percentComplete);
      const stage = String(body.stage || '').trim();
      if (!stage || !Number.isFinite(percent) || percent < 0 || percent > 100) throw new ApiError(400, 'Invalid progress entry');
      const b = body as any;
      const b64 = typeof b.mediaBase64 === 'string' ? b.mediaBase64 : '';
      if (b64) {
        entry.mediaUri = `data:${b.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'};base64,${b64.includes(',') ? b64.split(',')[1] : b64}`;
        entry.mediaType = b.mediaType === 'video' ? 'video' : 'image';
      } else if (b.mediaUri !== undefined) {
        entry.mediaUri = b.mediaUri || null;
        entry.mediaType = b.mediaType || null;
      }
      if (b.location !== undefined) entry.location = b.location || null;
      Object.assign(entry, { stage, percentComplete: percent, notes: String(body.notes || '') });
    }
    return commit({ ok: true });
  }
  const progressMatch = input.path.match(/^\/sites\/([^/]+)\/progress$/);
  if (progressMatch && input.method === 'GET') {
    userFromToken(database, input.token);
    const entries = progressHistory(database, progressMatch[1]);
    return { entries };
  }

  const attendanceMatch = input.path.match(/^\/sites\/([^/]+)\/attendance$/);
  if (attendanceMatch && input.method === 'GET') {
    userFromToken(database, input.token);
    const siteId = attendanceMatch[1];
    const date = input.query?.date || todayStr();
    const statuses = new Map(
      database.attendance
        .filter((record) => record.siteId === siteId && record.date === date)
        .map((record) => [record.workerId, record.status]),
    );
    const sheet: AttendanceRow[] = database.workers
      .filter((worker) => worker.siteId === siteId && (worker.active || statuses.has(worker.id)))
      .map((worker) => ({
        workerId: worker.id,
        name: worker.name,
        trade: worker.trade,
        dailyWage: worker.dailyWage,
        status: statuses.get(worker.id) || null,
      }));
    return { date, sheet };
  }

  const materialsMatch = input.path.match(/^\/sites\/([^/]+)\/materials$/);
  if (materialsMatch && input.method === 'GET') {
    userFromToken(database, input.token);
    return {
      materials: database.materials.filter((material) => material.siteId === materialsMatch[1]),
      history: database.stockTx.filter(tx => tx.siteId === materialsMatch[1]).reverse()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    };
  }

  const documentsMatch = input.path.match(/^\/sites\/([^/]+)\/documents$/);
  if (documentsMatch && input.method === 'GET') {
    userFromToken(database, input.token);
    return {
      documents: database.documents
        .filter((document) => document.siteId === documentsMatch[1])
        .map(({ base64: _base64, ...metadata }) => metadata),
    };
  }

  if (input.path === '/overview' && input.method === 'GET') {
    userFromToken(database, input.token);
    const bookings = database.bookings;
    const totalBookingsValue = round2(bookings.reduce((total, booking) => total + booking.amount, 0));
    const totalCollected = round2(
      database.payments.reduce((total, payment) => total + (payment.reversed ? 0 : payment.amount), 0),
    );
    const attendanceToday = database.attendance.filter((record) => record.date === todayStr());
    const markedAttendance = attendanceToday.length;
    const workerCount = database.workers.filter((worker) => worker.active).length;
    return {
      kpis: {
        totalSites: database.sites.length,
        activeSites: database.sites.filter((site) => site.status === 'active').length,
        totalWorkers: workerCount,
        attendancePct: workerCount ? Math.round((markedAttendance / workerCount) * 100) : 0,
        attendanceMarked: markedAttendance,
        totalBookings: bookings.length,
        totalBookingsValue,
        totalCollected,
        outstanding: round2(totalBookingsValue - totalCollected),
        lowStockCount: database.materials.filter((material) => material.stockQty <= material.reorderLevel).length,
      },
    };
  }

  const siteOverviewMatch = input.path.match(/^\/sites\/([^/]+)\/overview$/);
  if (siteOverviewMatch && input.method === 'GET') {
    userFromToken(database, input.token);
    const site = database.sites.find((candidate) => candidate.id === siteOverviewMatch[1]);
    if (!site) throw new ApiError(404, 'Site not found');
    return overviewForSite(database, site.id);
  }

  throw new ApiError(404, `Unsupported local endpoint: ${input.method} ${input.path}`);
}