export type Role = 'owner' | 'supervisor' | 'office' | 'accountant';
export type SiteStatus = 'active' | 'completed' | 'paused';
export type AttendanceStatus = 'present' | 'half_day' | 'absent' | 'leave';
export type StockTxType = 'inward' | 'issue' | 'adjust';
export type BookingStatus = 'booked' | 'registered' | 'cancelled';
export type PaymentMode = 'unspecified' | 'cash' | 'upi' | 'bank' | 'cheque';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface Site {
  id: string;
  name: string;
  location: string;
  status: SiteStatus;
  totalUnits: number;
  createdBy: string;
  createdAt: string;
}

export interface Worker {
  id: string;
  name: string;
  trade: string;
  phone: string;
  dailyWage: number;
  siteId: string;
  active: boolean;
}

export interface ProgressLocation {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  address?: string | null;
}

export interface ProgressEntry {
  id: string;
  siteId: string;
  date: string;
  stage: string;
  percentComplete: number;
  notes: string;
  mediaUri?: string | null;
  mediaType?: 'image' | 'video' | null;
  location?: ProgressLocation | null;
  createdAt: string;
}

export interface AttendanceRow {
  workerId: string;
  name: string;
  trade: string;
  dailyWage: number;
  status: AttendanceStatus | null;
}

export interface Material {
  id: string;
  siteId: string;
  name: string;
  unit: string;
  stockQty: number;
  rate: number;
  reorderLevel: number;
}

export interface StockTx {
  id: string;
  siteId: string;
  materialId: string;
  materialName?: string;
  unit?: string;
  type: StockTxType;
  qty: number;
  note: string;
  createdAt: string;
}

export interface ProofDoc {
  id: string;
  type: 'pan' | 'aadhaar' | 'other';
  name: string;
  dataUrl: string;
  uploadedAt: string;
}

export interface JointBuyer {
  name: string;
  nameEnglish?: string;
  pan?: string;
  age?: string;
  occupation?: string;
  religion?: string;
  address?: string;
}

export interface Booking {
  customerId?: string;
  id: string;
  siteId: string;
  buyerName: string;
  buyerNameEnglish?: string;
  buyerPhone: string;
  unitRef: string;
  amount: number;
  tokenAmount: number;
  paymentPlan?: string;
  status: BookingStatus;
  panProof?: string;
  aadhaarProof?: string;
  proofs?: ProofDoc[];
  jointBuyers?: JointBuyer[];
  agreementNo?: string;
  agreementDate?: string;
  createdBy: string;
  collected: number;
  createdAt: string;
}

export interface Payment {
  reversed?: boolean;
  receiptDeleted?: boolean;
  receiptSerial?: number;
  chequeDate?: string;
  id: string;
  siteId: string;
  bookingId: string;
  amount: number;
  mode: PaymentMode;
  note: string;
  date: string;
  bankName?: string;
  bankBranch?: string;
  refNo?: string;
  createdAt: string;
}

export interface LineItem {
  description: string;
  qty: number;
  rate: number;
  amount: number;
}

export interface Invoice {
  id: string;
  siteId: string;
  bookingId: string;
  number: string;
  date: string;
  lineItems: LineItem[];
  taxPercent: number;
  subtotal: number;
  total: number;
  amountInWords: string;
}

export interface Customer {
  inquirySource?: string;
  sourceDetail?: string;
  budget?: number;
  interest?: string;
  inquiryStage?: string;
  brokerId?: string;
  brokerName?: string;
  brokerAssignedAt?: string;
  id: string;
  siteId: string;
  name: string;
  nameGujarati?: string;
  nameEnglish?: string;
  phone: string;
  email?: string;
  pan?: string;
  age?: string;
  occupation?: string;
  religion?: string;
  address?: string;
  unitRef?: string;
  notes?: string;
  panProof?: string;
  aadhaarProof?: string;
  proofs?: ProofDoc[];
  jointBuyers?: JointBuyer[];
  agreementNo?: string;
  agreementDate?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DocMeta {
  id: string;
  siteId: string;
  title: string;
  category: string;
  mimeType: string;
  size: number;
  createdAt: string;
}

export interface CompanyKPIs {
  totalSites: number;
  activeSites: number;
  totalWorkers: number;
  attendancePct: number;
  attendanceMarked: number;
  totalBookings: number;
  totalBookingsValue: number;
  totalCollected: number;
  outstanding: number;
  lowStockCount: number;
}

export interface SiteOverview {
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
}

export interface BookingImportRow {
  buyerName: string;
  buyerPhone: string;
  unitRef: string;
  amount: number;
  tokenAmount: number;
  status: string;
}

export interface FlatShopInventory {
  id: string;
  siteId: string;
  block: string;
  floor: string;
  detail: string;
  unitNo: string;
  plotAreaSqmt: number;
  builtUpAreaSqmt: number;
  reraCarpetAreaSqmt: number;
  washBalconyAreaSqmt: number;
  openTerraceSqmt: number;
  saleDeedAmount: number;
  east: string;
  west: string;
  north: string;
  south: string;
  isShop: boolean;
  status: 'available' | 'booked' | 'registered' | 'blocked';
  createdAt: string;
  updatedAt: string;
}

export interface FlatShopImportRow {
  projectName: string;
  block: string;
  floor: string;
  detail: string;
  flatNo: string;
  plotAreaSqmt: number;
  builtUpAreaSqmt: number;
  reraCarpetAreaSqmt: number;
  washBalconyAreaSqmt: number;
  openTerraceSqmt: number;
  saleDeedAmount: number;
  east: string;
  west: string;
  north: string;
  south: string;
  isShop: boolean;
}