import { Document, Schema, Types, model } from 'mongoose';
import {
  AttendanceStatus,
  BookingStatus,
  LineItem,
  PaymentMode,
  Role,
  SiteStatus,
  StockTxType,
} from './types';

const opts = { timestamps: true };

/* ---------------- User ---------------- */
export interface IUser extends Document {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}
const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['owner', 'supervisor', 'office', 'accountant'], required: true },
  },
  opts,
);
export const User = model<IUser>('User', userSchema);

/* ---------------- Site ---------------- */
export interface ISite extends Document {
  name: string;
  location: string;
  status: SiteStatus;
  totalUnits: number;
  createdBy: Types.ObjectId;
}
const siteSchema = new Schema<ISite>(
  {
    name: { type: String, required: true },
    location: { type: String, default: '' },
    status: { type: String, enum: ['active', 'completed', 'paused'], default: 'active' },
    totalUnits: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  opts,
);
export const Site = model<ISite>('Site', siteSchema);

/* ---------------- Worker ---------------- */
export interface IWorker extends Document {
  name: string;
  trade: string;
  phone: string;
  dailyWage: number;
  siteId: Types.ObjectId;
  active: boolean;
}
const workerSchema = new Schema<IWorker>(
  {
    name: { type: String, required: true },
    trade: { type: String, default: '' },
    phone: { type: String, default: '' },
    dailyWage: { type: Number, default: 0 },
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true },
    active: { type: Boolean, default: true },
  },
  opts,
);
export const Worker = model<IWorker>('Worker', workerSchema);

/* ---------------- ProgressEntry ---------------- */
export interface IProgressLocation {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  address?: string | null;
}

export interface IProgressEntry extends Document {
  siteId: Types.ObjectId;
  date: string;
  stage: string;
  percentComplete: number;
  notes: string;
  mediaData?: Buffer | null;
  mediaType?: 'image' | 'video' | null;
  location?: IProgressLocation | null;
  createdBy: Types.ObjectId;
}
const progressSchema = new Schema<IProgressEntry>(
  {
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    date: { type: String, required: true },
    stage: { type: String, default: '' },
    percentComplete: { type: Number, default: 0, min: 0, max: 100 },
    notes: { type: String, default: '' },
    mediaData: { type: Buffer, default: null },
    mediaType: { type: String, default: null },
    location: {
      latitude: { type: Number },
      longitude: { type: Number },
      accuracy: { type: Number },
      address: { type: String },
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  opts,
);
export const ProgressEntry = model<IProgressEntry>('ProgressEntry', progressSchema);

/* ---------------- Attendance ---------------- */
export interface IAttendance extends Document {
  siteId: Types.ObjectId;
  date: string;
  workerId: Types.ObjectId;
  status: AttendanceStatus;
}
const attendanceSchema = new Schema<IAttendance>(
  {
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true },
    date: { type: String, required: true },
    workerId: { type: Schema.Types.ObjectId, ref: 'Worker', required: true },
    status: {
      type: String,
      enum: ['present', 'half_day', 'absent', 'leave'],
      default: 'present',
    },
  },
  opts,
);
attendanceSchema.index({ siteId: 1, date: 1, workerId: 1 }, { unique: true });
export const Attendance = model<IAttendance>('Attendance', attendanceSchema);

/* ---------------- Material ---------------- */
export interface IMaterial extends Document {
  siteId: Types.ObjectId;
  name: string;
  unit: string;
  stockQty: number;
  rate: number;
  reorderLevel: number;
}
const materialSchema = new Schema<IMaterial>(
  {
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    name: { type: String, required: true },
    unit: { type: String, default: 'unit' },
    stockQty: { type: Number, default: 0 },
    rate: { type: Number, default: 0 },
    reorderLevel: { type: Number, default: 0 },
  },
  opts,
);
export const Material = model<IMaterial>('Material', materialSchema);

/* ---------------- StockTx ---------------- */
export interface IStockTx extends Document {
  siteId: Types.ObjectId;
  materialId: Types.ObjectId;
  materialName?: string;
  unit?: string;
  type: StockTxType;
  qty: number;
  note: string;
  createdBy: Types.ObjectId;
}
const stockTxSchema = new Schema<IStockTx>(
  {
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    materialId: { type: Schema.Types.ObjectId, ref: 'Material', required: true },
    materialName: { type: String, default: '' },
    unit: { type: String, default: '' },
    type: { type: String, enum: ['inward', 'issue', 'adjust'], required: true },
    qty: { type: Number, required: true },
    note: { type: String, default: '' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  opts,
);
export const StockTx = model<IStockTx>('StockTx', stockTxSchema);

/* ---------------- Booking ---------------- */
export interface IBooking extends Document {
  siteId: Types.ObjectId;
  buyerName: string;
  buyerPhone: string;
  unitRef: string;
  amount: number;
  tokenAmount: number;
  paymentPlan?: string;
  status: BookingStatus;
  panProof?: string;
  aadhaarProof?: string;
  proofs?: { id: string; type: string; name: string; dataUrl: string; uploadedAt: string }[];
  jointBuyers?: { name: string; nameGujarati?: string; nameEnglish?: string; pan?: string; age?: string; occupation?: string; religion?: string; address?: string }[];
  agreementNo?: string;
  agreementDate?: string;
  createdBy: Types.ObjectId;
}
const bookingSchema = new Schema<IBooking>(
  {
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    buyerName: { type: String, required: true },
    buyerPhone: { type: String, default: '' },
    unitRef: { type: String, default: '' },
    amount: { type: Number, default: 0 },
    tokenAmount: { type: Number, default: 0 },
    paymentPlan: { type: String, default: 'general' },
    status: { type: String, enum: ['booked', 'registered', 'cancelled'], default: 'booked' },
    panProof: { type: String, default: '' },
    aadhaarProof: { type: String, default: '' },
    proofs: { type: [Schema.Types.Mixed], default: [] },
    jointBuyers: { type: [Schema.Types.Mixed], default: [] },
    agreementNo: { type: String, default: '' },
    agreementDate: { type: String, default: '' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  opts,
);
export const Booking = model<IBooking>('Booking', bookingSchema);

/* ---------------- Payment ---------------- */
export interface IPayment extends Document {
  siteId: Types.ObjectId;
  bookingId: Types.ObjectId;
  amount: number;
  mode: PaymentMode;
  note: string;
  date: string;
  bankName?: string;
  bankBranch?: string;
  refNo?: string;
  receiptDeleted?: boolean;
  reversed?: boolean;
  receiptSerial?: number;
  chequeDate?: string;
  createdBy: Types.ObjectId;
}
const paymentSchema = new Schema<IPayment>(
  {
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    amount: { type: Number, required: true },
    mode: { type: String, enum: ['cash', 'upi', 'bank', 'cheque'], default: 'cash' },
    note: { type: String, default: '' },
    date: { type: String, required: true },
    bankName: { type: String, default: '' },
    bankBranch: { type: String, default: '' },
    refNo: { type: String, default: '' },
    receiptDeleted: { type: Boolean, default: false },
    reversed: { type: Boolean, default: false },
    receiptSerial: { type: Number },
    chequeDate: { type: String, default: '' },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  opts,
);
export const Payment = model<IPayment>('Payment', paymentSchema);

/* ---------------- Invoice ---------------- */
export interface IInvoice extends Document {
  siteId: Types.ObjectId;
  bookingId: Types.ObjectId;
  number: string;
  date: string;
  lineItems: LineItem[];
  taxPercent: number;
  subtotal: number;
  total: number;
  amountInWords: string;
}
const invoiceSchema = new Schema<IInvoice>(
  {
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', required: true },
    number: { type: String, required: true },
    date: { type: String, required: true },
    lineItems: [
      {
        description: String,
        qty: Number,
        rate: Number,
        amount: Number,
      },
    ],
    taxPercent: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    total: { type: Number, default: 0 },
    amountInWords: { type: String, default: '' },
  },
  opts,
);
export const Invoice = model<IInvoice>('Invoice', invoiceSchema);

/* ---------------- FlatShopInventory ---------------- */
export interface IFlatShopInventory extends Document {
  siteId: Types.ObjectId;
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
}
const flatShopInventorySchema = new Schema<IFlatShopInventory>(
  {
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    block: { type: String, required: true },
    floor: { type: String, required: true },
    detail: { type: String, default: '' },
    unitNo: { type: String, required: true },
    plotAreaSqmt: { type: Number, default: 0 },
    builtUpAreaSqmt: { type: Number, default: 0 },
    reraCarpetAreaSqmt: { type: Number, default: 0 },
    washBalconyAreaSqmt: { type: Number, default: 0 },
    openTerraceSqmt: { type: Number, default: 0 },
    saleDeedAmount: { type: Number, default: 0 },
    east: { type: String, default: '' },
    west: { type: String, default: '' },
    north: { type: String, default: '' },
    south: { type: String, default: '' },
    isShop: { type: Boolean, default: false },
    status: { type: String, enum: ['available', 'booked', 'registered', 'blocked'], default: 'available' },
  },
  opts,
);
flatShopInventorySchema.index({ siteId: 1, unitNo: 1 }, { unique: true });
export const FlatShopInventory = model<IFlatShopInventory>('FlatShopInventory', flatShopInventorySchema);

/* ---------------- Customer ---------------- */
export interface ICustomer extends Document {
  siteId: Types.ObjectId;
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
  notes?: string;
  interest?: string;
  unitRef?: string;
  inquirySource?: string;
  sourceDetail?: string;
  inquiryStage?: string;
  budget?: number;
  brokerId?: string;
  brokerName?: string;
  brokerAssignedAt?: string;
  panProof?: string;
  aadhaarProof?: string;
  proofs?: { id: string; type: string; name: string; dataUrl: string; uploadedAt: string }[];
  jointBuyers?: { name: string; nameGujarati?: string; nameEnglish?: string; pan?: string; age?: string; occupation?: string; religion?: string; address?: string }[];
  agreementNo?: string;
  agreementDate?: string;
  status?: string;
}
const customerSchema = new Schema<ICustomer>(
  {
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    name: { type: String, required: true },
    nameGujarati: { type: String, default: '' },
    nameEnglish: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    pan: { type: String, default: '' },
    age: { type: String, default: '' },
    occupation: { type: String, default: '' },
    religion: { type: String, default: '' },
    address: { type: String, default: '' },
    notes: { type: String, default: '' },
    interest: { type: String, default: '' },
    unitRef: { type: String, default: '' },
    inquirySource: { type: String, default: '' },
    sourceDetail: { type: String, default: '' },
    inquiryStage: { type: String, default: 'New' },
    budget: { type: Number, default: 0 },
    brokerId: { type: String, default: '' },
    brokerName: { type: String, default: '' },
    brokerAssignedAt: { type: String, default: '' },
    panProof: { type: String, default: '' },
    aadhaarProof: { type: String, default: '' },
    proofs: { type: [Schema.Types.Mixed], default: [] },
    jointBuyers: { type: [Schema.Types.Mixed], default: [] },
    agreementNo: { type: String, default: '' },
    agreementDate: { type: String, default: '' },
    status: { type: String, default: 'lead' },
  },
  opts,
);
export const Customer = model<ICustomer>('Customer', customerSchema);

/* ---------------- Broker ---------------- */
export interface IBroker extends Document {
  siteId: Types.ObjectId;
  name: string;
  phone: string;
  firmName?: string;
  firm?: string;
  reraNo?: string;
  commissionPct?: number;
  rate?: number;
  active?: boolean;
  notes?: string;
  leads?: any[];
  payouts?: any[];
}
const brokerSchema = new Schema<IBroker>(
  {
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    name: { type: String, required: true },
    phone: { type: String, default: '' },
    firmName: { type: String, default: '' },
    firm: { type: String, default: '' },
    reraNo: { type: String, default: '' },
    commissionPct: { type: Number, default: 1 },
    rate: { type: Number, default: 1 },
    active: { type: Boolean, default: true },
    notes: { type: String, default: '' },
    leads: { type: [Schema.Types.Mixed], default: [] },
    payouts: { type: [Schema.Types.Mixed], default: [] },
  },
  opts,
);
export const Broker = model<IBroker>('Broker', brokerSchema);

/* ---------------- Document ---------------- */
export interface IDocument extends Document {
  siteId: Types.ObjectId;
  title: string;
  category: string;
  mimeType: string;
  size: number;
  data: Buffer;
  uploadedBy: Types.ObjectId;
}
const documentSchema = new Schema<IDocument>(
  {
    siteId: { type: Schema.Types.ObjectId, ref: 'Site', required: true, index: true },
    title: { type: String, required: true },
    category: { type: String, default: 'general' },
    mimeType: { type: String, default: 'application/octet-stream' },
    size: { type: Number, default: 0 },
    data: { type: Buffer, required: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  opts,
);
export const DocFile = model<IDocument>('Document', documentSchema);
