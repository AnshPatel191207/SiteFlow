import bcrypt from 'bcryptjs';
import {
  Attendance,
  Booking,
  Invoice,
  Material,
  Payment,
  ProgressEntry,
  Site,
  StockTx,
  User,
  Worker,
} from './models';
import { AttendanceStatus, LineItem, PaymentMode } from './types';
import { amountInWords, round2, todayStr } from './util';

function dateNDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

const TRADES = ['Mason', 'Helper', 'Electrician', 'Plumber', 'Carpenter', 'Painter'];
const STAGES = ['Excavation', 'Foundation', 'Plinth', 'Superstructure', 'Brickwork', 'Plastering', 'Finishing'];

export async function seedDemo(): Promise<{ ok: boolean; message: string }> {
  // Always ensure demo users exist
  const demoUsers = [
    { name: 'Demo Owner', email: 'owner@siteflow.app', role: 'owner' as const },
    { name: 'Demo Supervisor', email: 'supervisor@siteflow.app', role: 'supervisor' as const },
    { name: 'Demo Office', email: 'office@siteflow.app', role: 'office' as const },
    { name: 'Demo Accountant', email: 'accountant@siteflow.app', role: 'accountant' as const },
  ];
  const passwordHash = await bcrypt.hash('demo1234', 10);
  const users = [];
  for (const u of demoUsers) {
    const found = await User.findOne({ email: u.email });
    users.push(found || (await User.create({ ...u, passwordHash })));
  }
  const owner = users[0];
  const supervisor = users[1];
  const accountant = users[3];

  const existing = await Site.countDocuments();
  if (existing > 0) {
    return { ok: true, message: 'Users ensured. Site data already present.' };
  }

  // Sites
  const siteDefs = [
    { name: 'Skyline Residency', location: 'Whitefield, Bengaluru', status: 'active' as const, totalUnits: 48 },
    { name: 'Green Meadows Villas', location: 'Sarjapur, Bengaluru', status: 'active' as const, totalUnits: 24 },
    { name: 'Harbor Business Park', location: 'Navi Mumbai', status: 'paused' as const, totalUnits: 60 },
  ];
  const sites = [];
  for (const s of siteDefs) sites.push(await Site.create({ ...s, createdBy: owner._id }));

  // Workers (12 total across sites)
  const workers = [];
  for (let i = 0; i < 12; i++) {
    const site = sites[i % sites.length];
    workers.push(
      await Worker.create({
        name: `Worker ${i + 1}`,
        trade: TRADES[i % TRADES.length],
        phone: `98${String(10000000 + i * 12345).slice(0, 8)}`,
        dailyWage: 550 + (i % 5) * 75,
        siteId: site._id,
        active: true,
      }),
    );
  }

  // 30 days progress + attendance for first two active sites
  const attStatuses: AttendanceStatus[] = ['present', 'present', 'present', 'half_day', 'absent', 'leave'];
  for (const site of sites.slice(0, 2)) {
    const siteWorkers = workers.filter((w) => String(w.siteId) === String(site._id));
    for (let d = 29; d >= 0; d--) {
      const date = dateNDaysAgo(d);
      const pct = Math.min(100, Math.round(((29 - d) / 29) * (site.status === 'active' ? 72 : 40)) + 8);
      await ProgressEntry.create({
        siteId: site._id,
        date,
        stage: STAGES[Math.min(STAGES.length - 1, Math.floor(((29 - d) / 29) * STAGES.length))],
        percentComplete: pct,
        notes: d === 0 ? 'On schedule. Weather clear.' : '',
        createdBy: supervisor._id,
      });
      for (let wi = 0; wi < siteWorkers.length; wi++) {
        await Attendance.create({
          siteId: site._id,
          date,
          workerId: siteWorkers[wi]._id,
          status: attStatuses[(wi + d) % attStatuses.length],
        });
      }
    }
  }

  // 6 materials with transactions
  const matDefs = [
    { name: 'Cement (OPC 53)', unit: 'bag', stockQty: 240, rate: 410, reorderLevel: 100 },
    { name: 'TMT Steel 12mm', unit: 'kg', stockQty: 80, rate: 68, reorderLevel: 200 },
    { name: 'River Sand', unit: 'cft', stockQty: 900, rate: 55, reorderLevel: 300 },
    { name: 'Bricks (Red Clay)', unit: 'nos', stockQty: 5200, rate: 9, reorderLevel: 2000 },
    { name: 'M-Sand', unit: 'cft', stockQty: 150, rate: 48, reorderLevel: 250 },
    { name: 'Aggregate 20mm', unit: 'cft', stockQty: 620, rate: 42, reorderLevel: 200 },
  ];
  for (let i = 0; i < matDefs.length; i++) {
    const site = sites[i % 2];
    const mat = await Material.create({ ...matDefs[i], siteId: site._id });
    await StockTx.create({
      siteId: site._id,
      materialId: mat._id,
      type: 'inward',
      qty: matDefs[i].stockQty,
      note: 'Opening stock',
      createdBy: supervisor._id,
    });
    await StockTx.create({
      siteId: site._id,
      materialId: mat._id,
      type: 'issue',
      qty: Math.round(matDefs[i].stockQty * 0.15),
      note: 'Site consumption',
      createdBy: supervisor._id,
    });
  }

  // 5 bookings with payments
  const modes: PaymentMode[] = ['cash', 'upi', 'bank', 'cheque'];
  const bookingDefs = [
    { buyerName: 'Ramesh Kumar', buyerPhone: '9845012345', unitRef: 'A-302', amount: 5850000, tokenAmount: 200000 },
    { buyerName: 'Priya Nair', buyerPhone: '9845067890', unitRef: 'B-104', amount: 4200000, tokenAmount: 150000 },
    { buyerName: 'Imran Sheikh', buyerPhone: '9845054321', unitRef: 'A-505', amount: 6750000, tokenAmount: 250000 },
    { buyerName: 'Anita Desai', buyerPhone: '9845098765', unitRef: 'V-07', amount: 9200000, tokenAmount: 500000 },
    { buyerName: 'Vivek Rao', buyerPhone: '9845011223', unitRef: 'V-11', amount: 8850000, tokenAmount: 300000 },
  ];
  const bookings = [];
  for (let i = 0; i < bookingDefs.length; i++) {
    const site = sites[i % 2];
    const b = await Booking.create({
      ...bookingDefs[i],
      siteId: site._id,
      status: i === 3 ? 'registered' : 'booked',
      createdBy: owner._id,
    });
    bookings.push(b);
    // token + a couple of installments
    await Payment.create({
      siteId: site._id,
      bookingId: b._id,
      amount: bookingDefs[i].tokenAmount,
      mode: 'upi',
      note: 'Booking token',
      date: dateNDaysAgo(20 - i),
      createdBy: accountant._id,
    });
    const inst = round2(bookingDefs[i].amount * 0.25);
    await Payment.create({
      siteId: site._id,
      bookingId: b._id,
      amount: inst,
      mode: modes[i % modes.length],
      note: 'Installment 1',
      date: dateNDaysAgo(10 - i),
      createdBy: accountant._id,
    });
  }

  // 1 invoice for first booking
  const b0 = bookings[0];
  const subtotal = round2(b0.amount);
  const taxPercent = 5;
  const total = round2(subtotal + (subtotal * taxPercent) / 100);
  const lineItems: LineItem[] = [
    { description: `Sale consideration for Unit ${b0.unitRef}`, qty: 1, rate: subtotal, amount: subtotal },
  ];
  await Invoice.create({
    siteId: b0.siteId,
    bookingId: b0._id,
    number: `INV-${new Date().getFullYear()}-0001`,
    date: todayStr(),
    lineItems,
    taxPercent,
    subtotal,
    total,
    amountInWords: amountInWords(total),
  });

  return { ok: true, message: 'Demo data created: 3 sites, 12 workers, progress + attendance, materials, bookings, 1 invoice.' };
}
