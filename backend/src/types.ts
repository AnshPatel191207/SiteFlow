export type Role = 'owner' | 'supervisor' | 'office' | 'accountant';
export type SiteStatus = 'active' | 'completed' | 'paused';
export type AttendanceStatus = 'present' | 'half_day' | 'absent' | 'leave';
export type StockTxType = 'inward' | 'issue' | 'adjust';
export type BookingStatus = 'booked' | 'registered' | 'cancelled';
export type PaymentMode = 'cash' | 'upi' | 'bank' | 'cheque';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface LineItem {
  description: string;
  qty: number;
  rate: number;
  amount: number;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
