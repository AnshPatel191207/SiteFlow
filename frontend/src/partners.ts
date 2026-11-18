import { round2 } from './format';

export interface Broker {
  id: string;
  siteId: string;
  name: string;
  firm: string;
  phone: string;
  rate: number;
  active: boolean;
  leads: BrokerLead[];
  payouts: { id: string; date: string; amount: number; reference: string }[];
}
export interface BrokerLead {
  id: string;
  name: string;
  phone: string;
  interest: string;
  date: string;
  stage: 'New' | 'Visited' | 'Lost' | 'Won';
  deal?: { bookingId: string; unit: string; date: string; amount: number; rate: number; commission: number };
}
export type BrokerAction =
  | { kind: 'profile'; brokerId?: string; name: string; firm: string; phone: string; rate: number }
  | { kind: 'deleteBroker'; brokerId: string }
  | { kind: 'deleteLead' | 'unlinkDeal'; brokerId: string; leadId: string }
  | { kind: 'deletePayout'; brokerId: string; payoutId: string }
  | { kind: 'toggle'; brokerId: string }
  | { kind: 'lead'; brokerId: string; name: string; phone: string; interest: string }
  | { kind: 'stage'; brokerId: string; leadId: string; stage: 'New' | 'Visited' | 'Lost' }
  | { kind: 'convert'; brokerId: string; leadId: string; bookingId: string }
  | { kind: 'pay'; brokerId: string; amount: number; reference: string };

export function commissionFor(amount: number, rate: number): number {
  return round2(amount * rate / 100);
}

export function brokerTotals(broker: Broker) {
  const deals = broker.leads.flatMap(lead => lead.deal ? [lead.deal] : []);
  const earned = deals.reduce((sum,d) => sum + commissionFor(d.amount, d.rate), 0);
  const paid = broker.payouts.reduce((sum,p) => sum + p.amount, 0);
  return { deals: deals.length, earned, paid, due: Math.round((earned-paid)*100)/100,
    conversion: broker.leads.length ? Math.round(100*deals.length/broker.leads.length) : 0 };
}
export interface ReportSection { title: string; columns: string[]; rows: string[][] }
export interface MonthlyReport { site: string; month: string; metrics: [string,string][]; sections: ReportSection[] }
