import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import { requireAuth, requireRole, signJWT } from './auth';
import {
  Attendance,
  Booking,
  Broker,
  Customer,
  DocFile,
  FlatShopInventory,
  Invoice,
  Material,
  Payment,
  ProgressEntry,
  Site,
  StockTx,
  User,
  Worker,
} from './models';
import { AttendanceStatus, PaymentMode, StockTxType } from './types';
import { amountInWords, round2, todayStr } from './util';
import { seedDemo } from './seed';

const r = Router();

/* -------------------------------------------------------------------------- */
/*                                AUTH ROUTES                                 */
/* -------------------------------------------------------------------------- */

r.post('/auth/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      res.status(400).json({ error: 'Name, email, and password are required' });
      return;
    }
    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      res.status(409).json({ error: 'User with this email already exists' });
      return;
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email: email.toLowerCase().trim(),
      passwordHash,
      role: role || 'supervisor',
    });
    const token = signJWT({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    });
    res.status(201).json({
      token,
      user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Registration failed' });
  }
});

r.post('/auth/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required' });
      return;
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: 'Invalid email or password' });
      return;
    }
    const token = signJWT({
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    });
    res.json({
      token,
      user: { id: user._id.toString(), name: user.name, email: user.email, role: user.role },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Login failed' });
  }
});

r.get('/auth/me', requireAuth, async (req: Request, res: Response): Promise<void> => {
  res.json({ user: req.user });
});

/* -------------------------------------------------------------------------- */
/*                                 SEED DEMO                                  */
/* -------------------------------------------------------------------------- */

const handleSeed = async (_req: Request, res: Response): Promise<void> => {
  try {
    const result = await seedDemo();
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Seeding failed' });
  }
};

r.post('/seed', handleSeed);
r.post('/seed/demo', handleSeed);

/* -------------------------------------------------------------------------- */
/*                                SITES ROUTES                                */
/* -------------------------------------------------------------------------- */

r.get('/sites', requireAuth, async (_req: Request, res: Response): Promise<void> => {
  try {
    const sites = await Site.find().sort({ createdAt: -1 });
    const formatted = sites.map((s) => ({
      id: s._id.toString(),
      name: s.name,
      location: s.location,
      status: s.status,
      totalUnits: s.totalUnits,
      createdAt: (s as any).createdAt?.toISOString?.() || new Date().toISOString(),
      updatedAt: (s as any).updatedAt?.toISOString?.() || new Date().toISOString(),
    }));
    res.json({ sites: formatted });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { name, location, status, totalUnits } = req.body;
    if (!name) {
      res.status(400).json({ error: 'Site name is required' });
      return;
    }
    const site = await Site.create({
      name,
      location: location || '',
      status: status || 'active',
      totalUnits: totalUnits || 0,
      createdBy: new Types.ObjectId(req.user!.id),
    });
    res.status(201).json({
      site: {
        id: site._id.toString(),
        name: site.name,
        location: site.location,
        status: site.status,
        totalUnits: site.totalUnits,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.patch('/sites/:id', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    const site = await Site.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!site) {
      res.status(404).json({ error: 'Site not found' });
      return;
    }
    res.json({
      site: {
        id: site._id.toString(),
        name: site.name,
        location: site.location,
        status: site.status,
        totalUnits: site.totalUnits,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.delete('/sites/:id', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    const site = await Site.findByIdAndDelete(req.params.id);
    if (!site) {
      res.status(404).json({ error: 'Site not found' });
      return;
    }
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                         FLAT / SHOP INVENTORY ROUTES                       */
/* -------------------------------------------------------------------------- */

const toInventoryDto = (item: any) => ({
  id: item._id.toString(),
  siteId: item.siteId.toString(),
  block: item.block,
  floor: item.floor,
  detail: item.detail,
  unitNo: item.unitNo,
  plotAreaSqmt: item.plotAreaSqmt,
  builtUpAreaSqmt: item.builtUpAreaSqmt,
  reraCarpetAreaSqmt: item.reraCarpetAreaSqmt,
  washBalconyAreaSqmt: item.washBalconyAreaSqmt,
  openTerraceSqmt: item.openTerraceSqmt,
  saleDeedAmount: item.saleDeedAmount,
  east: item.east,
  west: item.west,
  north: item.north,
  south: item.south,
  isShop: item.isShop,
  status: item.status,
  createdAt: item.createdAt?.toISOString?.() || new Date().toISOString(),
  updatedAt: item.updatedAt?.toISOString?.() || new Date().toISOString(),
});

r.get('/sites/:siteId/inventory', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const { block, floor, isShop, status, search } = req.query;
    const query: any = { siteId };
    if (block) query.block = block;
    if (floor) query.floor = floor;
    if (isShop !== undefined) query.isShop = isShop === 'true' || isShop === '1';
    if (status) query.status = status;
    if (search) {
      const cleanSearch = String(search).trim();
      const noHyphen = cleanSearch.replace(/[\s\-_]/g, '');
      const regexPattern = cleanSearch.replace(/[\s\-_]/g, '[\\s\\-_]?');
      query.$or = [
        { unitNo: { $regex: regexPattern, $options: 'i' } },
        { detail: { $regex: cleanSearch, $options: 'i' } },
      ];
    }
    const inventory = await FlatShopInventory.find(query).sort({ unitNo: 1 });
    res.json({ inventory: inventory.map(toInventoryDto) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites/:siteId/inventory', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    const item = await FlatShopInventory.create({
      ...req.body,
      siteId: req.params.siteId,
    });
    res.status(201).json({ unit: toInventoryDto(item) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.patch('/inventory/:id', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    const item = await FlatShopInventory.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!item) {
      res.status(404).json({ error: 'Unit not found' });
      return;
    }
    res.json({ unit: toInventoryDto(item) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.delete('/inventory/:id', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    const item = await FlatShopInventory.findByIdAndDelete(req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Unit not found' });
      return;
    }
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites/:siteId/import/inventory', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const { rows } = req.body;
    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ error: 'Empty or invalid rows list' });
      return;
    }

    const errors: string[] = [];
    const bulkOps = [];

    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const unitNo = (r.flatNo || r.unitNo || '').trim();
      if (!unitNo) {
        errors.push(`Row ${i + 1}: Unit number missing`);
        continue;
      }
      bulkOps.push({
        updateOne: {
          filter: { siteId: new Types.ObjectId(siteId), unitNo },
          update: {
            $set: {
              siteId: new Types.ObjectId(siteId),
              block: (r.block || '').trim(),
              floor: (r.floor || '').trim(),
              detail: (r.detail || `${r.floor || ''} - ${unitNo}`).trim(),
              unitNo,
              plotAreaSqmt: Number(Number(r.plotAreaSqmt || 0).toFixed(2)),
              builtUpAreaSqmt: Number(Number(r.builtUpAreaSqmt || 0).toFixed(2)),
              reraCarpetAreaSqmt: Number(Number(r.reraCarpetAreaSqmt || 0).toFixed(2)),
              washBalconyAreaSqmt: Number(Number(r.washBalconyAreaSqmt || 0).toFixed(2)),
              openTerraceSqmt: Number(Number(r.openTerraceSqmt || 0).toFixed(2)),
              saleDeedAmount: Number(r.saleDeedAmount) || 0,
              east: r.east || '',
              west: r.west || '',
              north: r.north || '',
              south: r.south || '',
              isShop: Boolean(r.isShop),
              status: r.status || 'available',
            },
          },
          upsert: true,
        },
      });
    }

    if (bulkOps.length > 0) {
      await FlatShopInventory.bulkWrite(bulkOps);
    }

    res.json({ ok: true, count: bulkOps.length, errors });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                              MATERIALS ROUTES                              */
/* -------------------------------------------------------------------------- */

const toMaterialDto = (m: any) => ({
  id: m._id.toString(),
  siteId: m.siteId.toString(),
  name: m.name,
  unit: m.unit,
  stockQty: m.stockQty,
  rate: m.rate,
  reorderLevel: m.reorderLevel,
});

r.get('/sites/:siteId/materials', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const materials = await Material.find({ siteId }).sort({ name: 1 });
    const history = await StockTx.find({ siteId }).sort({ createdAt: -1 }).limit(100).populate('materialId');
    res.json({
      materials: materials.map(toMaterialDto),
      history: history.map((h) => ({
        id: h._id.toString(),
        siteId: h.siteId.toString(),
        materialId: (h.materialId as any)?._id?.toString() || h.materialId?.toString() || '',
        materialName: (h as any).materialName || (h.materialId as any)?.name || 'Material',
        unit: (h as any).unit || (h.materialId as any)?.unit || '',
        type: h.type,
        qty: h.qty,
        note: h.note,
        createdAt: (h as any).createdAt?.toISOString?.() || new Date().toISOString(),
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites/:siteId/materials', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const material = await Material.create({ ...req.body, siteId: req.params.siteId });
    if (material.stockQty > 0) {
      await StockTx.create({
        siteId: material.siteId,
        materialId: material._id,
        materialName: material.name,
        unit: material.unit,
        type: 'inward',
        qty: material.stockQty,
        note: 'Opening stock / addition',
        createdBy: new Types.ObjectId(req.user!.id),
      });
    }
    res.status(201).json({ material: toMaterialDto(material) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.patch('/materials/:id', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const material = await Material.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!material) {
      res.status(404).json({ error: 'Material not found' });
      return;
    }
    res.json({ material: toMaterialDto(material) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.delete('/materials/:id', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    const material = await Material.findById(req.params.id);
    if (material) {
      await StockTx.updateMany(
        { materialId: material._id },
        { $set: { materialName: material.name, unit: material.unit } }
      );
      await Material.findByIdAndDelete(req.params.id);
    }
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/materials/:id/move', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { type, qty, note } = req.body;
    const material = await Material.findById(req.params.id);
    if (!material) {
      res.status(404).json({ error: 'Material not found' });
      return;
    }
    await StockTx.create({
      siteId: material.siteId,
      materialId: material._id,
      materialName: material.name,
      unit: material.unit,
      type,
      qty: Number(qty),
      note: note || '',
      createdBy: new Types.ObjectId(req.user!.id),
    });
    if (type === 'inward') material.stockQty += Number(qty);
    else if (type === 'issue') material.stockQty = Math.max(0, material.stockQty - Number(qty));
    else if (type === 'adjust') material.stockQty = Number(qty);
    await material.save();
    res.json({ material: toMaterialDto(material) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                        WORKERS & ATTENDANCE ROUTES                         */
/* -------------------------------------------------------------------------- */

const toWorkerDto = (w: any) => ({
  id: w._id.toString(),
  siteId: w.siteId.toString(),
  name: w.name,
  trade: w.trade,
  phone: w.phone,
  dailyWage: w.dailyWage,
  active: w.active,
});

r.get('/workers', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const query: any = {};
    if (req.query.siteId) query.siteId = req.query.siteId;
    if (req.query.activeOnly === '1') query.active = true;
    const workers = await Worker.find(query).sort({ name: 1 });
    res.json({ workers: workers.map(toWorkerDto) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/workers', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const worker = await Worker.create(req.body);
    res.status(201).json({ worker: toWorkerDto(worker) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.patch('/workers/:id', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const worker = await Worker.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!worker) {
      res.status(404).json({ error: 'Worker not found' });
      return;
    }
    res.json({ worker: toWorkerDto(worker) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.delete('/workers/:id', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    await Worker.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.get('/sites/:siteId/attendance', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const date = (req.query.date as string) || todayStr();
    const workers = await Worker.find({ siteId, active: true }).sort({ name: 1 });
    const records = await Attendance.find({ siteId, date });
    const recMap = new Map(records.map((r) => [r.workerId.toString(), r.status]));
    const sheet = workers.map((w) => ({
      workerId: w._id.toString(),
      workerName: w.name,
      trade: w.trade,
      dailyWage: w.dailyWage,
      status: (recMap.get(w._id.toString()) || 'present') as AttendanceStatus,
    }));
    res.json({ date, sheet });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites/:siteId/attendance', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const { workerId, date, status } = req.body;
    await Attendance.findOneAndUpdate(
      { siteId, workerId, date },
      { status },
      { upsert: true, new: true }
    );
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites/:siteId/attendance/bulk', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const { date, status } = req.body;
    const workers = await Worker.find({ siteId, active: true });
    const ops = workers.map((w) => ({
      updateOne: {
        filter: { siteId, date, workerId: w._id },
        update: { $set: { status } },
        upsert: true,
      },
    }));
    await Attendance.bulkWrite(ops);
    res.json({ ok: true, count: workers.length });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                         BOOKINGS & PAYMENTS ROUTES                         */
/* -------------------------------------------------------------------------- */

const toBookingDto = (b: any, collected = 0) => ({
  id: b._id.toString(),
  siteId: b.siteId.toString(),
  buyerName: b.buyerName,
  buyerNameEnglish: b.buyerNameEnglish || '',
  buyerPhone: b.buyerPhone,
  unitRef: b.unitRef,
  amount: b.amount,
  tokenAmount: b.tokenAmount,
  paymentPlan: b.paymentPlan || 'general',
  status: b.status,
  panProof: b.panProof || '',
  aadhaarProof: b.aadhaarProof || '',
  proofs: b.proofs || [],
  jointBuyers: b.jointBuyers || [],
  agreementNo: b.agreementNo || '',
  agreementDate: b.agreementDate || '',
  collected,
  createdAt: b.createdAt?.toISOString?.() || new Date().toISOString(),
  updatedAt: b.updatedAt?.toISOString?.() || new Date().toISOString(),
});

r.get('/sites/:siteId/bookings', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const { search } = req.query;
    const query: any = { siteId };
    if (search) {
      const cleanSearch = String(search).trim();
      const regexPattern = cleanSearch.replace(/[\s\-_]/g, '[\\s\\-_]?');
      query.$or = [
        { buyerName: { $regex: cleanSearch, $options: 'i' } },
        { buyerPhone: { $regex: cleanSearch, $options: 'i' } },
        { unitRef: { $regex: regexPattern, $options: 'i' } },
      ];
    }
    const bookings = await Booking.find(query).sort({ createdAt: -1 });
    const bookingIds = bookings.map((b) => b._id);
    const payments = await Payment.find({ bookingId: { $in: bookingIds } });
    const collectedMap = new Map<string, number>();
    for (const p of payments) {
      if (!p.reversed) {
        const id = p.bookingId.toString();
        collectedMap.set(id, (collectedMap.get(id) || 0) + p.amount);
      }
    }
    res.json({
      bookings: bookings.map((b) => toBookingDto(b, collectedMap.get(b._id.toString()) || 0)),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites/:siteId/bookings', requireAuth, requireRole('owner', 'office'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const { tokenPayment, contact, skipTokenRecord: _skip, ...bookingFields } = req.body || {};
    const payload = {
      ...bookingFields,
      siteId,
      createdBy: new Types.ObjectId(req.user!.id),
    };
    let booking: any;
    try {
      booking = await Booking.create(payload);
    } catch (createErr: any) {
      if (createErr?.code === 11000 && String(createErr?.message || '').includes('bookingId_1')) {
        await Booking.collection.dropIndex('bookingId_1').catch(() => {});
        booking = await Booking.create(payload);
      } else {
        throw createErr;
      }
    }

    // Mark inventory as booked
    if (booking.unitRef) {
      await FlatShopInventory.findOneAndUpdate(
        { siteId, unitNo: booking.unitRef },
        { status: 'booked' },
      );
    }

    // Record initial token payment in the same request if tokenAmount > 0
    let createdPayment: any = null;
    const tokenVal = Number(booking.tokenAmount) || 0;
    if (tokenVal > 0) {
      const highestPayment = await Payment.findOne({ siteId, receiptSerial: { $exists: true } }).sort({ receiptSerial: -1 });
      const receiptSerial = (highestPayment?.receiptSerial || 0) + 1;
      createdPayment = await Payment.create({
        siteId,
        bookingId: booking._id,
        amount: tokenVal,
        mode: 'bank',
        date: tokenPayment?.date || todayStr(),
        bankName: tokenPayment?.bankName || undefined,
        refNo: tokenPayment?.refNo || undefined,
        note: tokenPayment?.note || 'Booking token',
        receiptSerial,
        createdBy: new Types.ObjectId(req.user!.id),
      });
    }

    // Create/update linked customer and sync broker pipeline in the same request
    let linkedCustomer: any = null;
    if (contact && typeof contact === 'object') {
      const cBrokerId = String(contact.brokerId || '').trim();
      const cBrokerName = String(contact.brokerName || '').trim();
      const hasBroker = Boolean(cBrokerId || cBrokerName);

      if (contact.convertingLeadId) {
        linkedCustomer = await Customer.findById(contact.convertingLeadId);
      }
      if (!linkedCustomer && booking.unitRef) {
        linkedCustomer = await Customer.findOne({ siteId, unitRef: booking.unitRef });
      }
      if (!linkedCustomer && (booking.buyerPhone || booking.buyerName)) {
        linkedCustomer = await Customer.findOne({
          siteId,
          $or: [
            ...(booking.buyerPhone ? [{ phone: booking.buyerPhone }] : []),
            ...(booking.buyerName ? [{ name: booking.buyerName }] : []),
          ],
        });
      }
      if (!linkedCustomer) {
        linkedCustomer = new Customer({
          siteId,
          name: booking.buyerName,
          phone: booking.buyerPhone || '',
        });
      }

      linkedCustomer.name = booking.buyerName;
      linkedCustomer.phone = booking.buyerPhone || '';
      if (contact.email !== undefined) linkedCustomer.email = String(contact.email).trim();
      if (contact.pan !== undefined) linkedCustomer.pan = String(contact.pan).trim().toUpperCase();
      if (contact.address !== undefined) linkedCustomer.address = String(contact.address).trim();
      if (booking.unitRef) linkedCustomer.unitRef = booking.unitRef;
      if (contact.notes !== undefined) linkedCustomer.notes = String(contact.notes).trim();
      if (bookingFields.jointBuyers !== undefined) linkedCustomer.jointBuyers = bookingFields.jointBuyers;
      if (hasBroker) {
        if (cBrokerId !== (linkedCustomer.brokerId || '') || cBrokerName !== (linkedCustomer.brokerName || '')) {
          linkedCustomer.brokerAssignedAt = new Date().toISOString();
        }
        linkedCustomer.brokerId = cBrokerId;
        linkedCustomer.brokerName = cBrokerName;
      }
      linkedCustomer.inquiryStage = 'Converted';
      linkedCustomer.status = 'booked';
      await linkedCustomer.save();
      await syncCustomerBrokerToPipeline(siteId, linkedCustomer, booking);
    }

    res.status(201).json({
      booking: toBookingDto(booking, createdPayment ? tokenVal : 0),
      ...(createdPayment ? { payment: toPaymentDto(createdPayment) } : {}),
      ...(linkedCustomer ? { customer: toCustomerDto(linkedCustomer) } : {}),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.patch('/bookings/:id', requireAuth, requireRole('owner', 'office'), async (req: Request, res: Response): Promise<void> => {
  try {
    const booking = await Booking.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    const payments = await Payment.find({ bookingId: booking._id });
    const collected = payments.reduce((sum, p) => sum + (p.reversed ? 0 : p.amount), 0);
    res.json({ booking: toBookingDto(booking, collected) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const handleBookingContactUpdate = async (req: Request, res: Response): Promise<void> => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    const {
      name,
      nameGujarati,
      nameEnglish,
      phone,
      email,
      pan,
      age,
      occupation,
      religion,
      address,
      unitRef,
      notes,
      brokerId,
      brokerName,
      jointBuyers,
      panProof,
      aadhaarProof,
      proofs,
      agreementNo,
      agreementDate,
    } = req.body;

    if (name !== undefined) booking.buyerName = String(name).trim();
    if (nameEnglish !== undefined) (booking as any).buyerNameEnglish = String(nameEnglish).trim();
    if (phone !== undefined) booking.buyerPhone = String(phone).trim();
    if (unitRef !== undefined) booking.unitRef = String(unitRef).trim();
    if (jointBuyers !== undefined) (booking as any).jointBuyers = jointBuyers;
    if (panProof !== undefined) booking.panProof = panProof;
    if (aadhaarProof !== undefined) booking.aadhaarProof = aadhaarProof;
    if (proofs !== undefined) booking.proofs = proofs;
    if (agreementNo !== undefined) (booking as any).agreementNo = String(agreementNo).trim();
    if (agreementDate !== undefined) (booking as any).agreementDate = String(agreementDate).trim();
    await booking.save();

    let customer = await Customer.findOne({
      siteId: booking.siteId,
      $or: [
        { unitRef: booking.unitRef },
        { name: booking.buyerName },
        { phone: booking.buyerPhone },
      ],
    });
    if (!customer) {
      customer = new Customer({
        siteId: booking.siteId,
        name: booking.buyerName,
        phone: booking.buyerPhone,
        unitRef: booking.unitRef,
      });
    }
    if (name !== undefined) customer.name = String(name).trim();
    if (nameGujarati !== undefined) customer.nameGujarati = String(nameGujarati).trim();
    if (nameEnglish !== undefined) customer.nameEnglish = String(nameEnglish).trim();
    if (phone !== undefined) customer.phone = String(phone).trim();
    if (email !== undefined) customer.email = String(email).trim();
    if (pan !== undefined) customer.pan = String(pan).trim().toUpperCase();
    if (age !== undefined) customer.age = String(age).trim();
    if (occupation !== undefined) customer.occupation = String(occupation).trim();
    if (religion !== undefined) customer.religion = String(religion).trim();
    if (address !== undefined) customer.address = String(address).trim();
    if (unitRef !== undefined) customer.unitRef = String(unitRef).trim();
    if (notes !== undefined) customer.notes = String(notes).trim();
    if (brokerId !== undefined) {
      const nextId = String(brokerId || '');
      if (nextId && nextId !== customer.brokerId) {
        customer.brokerAssignedAt = new Date().toISOString();
      } else if (!nextId && !brokerName) {
        customer.brokerAssignedAt = '';
      }
      customer.brokerId = nextId;
    }
    if (brokerName !== undefined) {
      const nextName = String(brokerName || '');
      if (nextName && nextName !== customer.brokerName && !customer.brokerAssignedAt) {
        customer.brokerAssignedAt = new Date().toISOString();
      } else if (!nextName && !customer.brokerId) {
        customer.brokerAssignedAt = '';
      }
      customer.brokerName = nextName;
    }
    if (jointBuyers !== undefined) customer.jointBuyers = jointBuyers;
    if (panProof !== undefined) customer.panProof = panProof;
    if (aadhaarProof !== undefined) customer.aadhaarProof = aadhaarProof;
    if (proofs !== undefined) customer.proofs = proofs;
    if (agreementNo !== undefined) (customer as any).agreementNo = String(agreementNo).trim();
    if (agreementDate !== undefined) (customer as any).agreementDate = String(agreementDate).trim();
    customer.status = 'booked';
    await customer.save();
    await syncCustomerBrokerToPipeline(booking.siteId.toString(), customer, booking);

    const payments = await Payment.find({ bookingId: booking._id });
    const collected = payments.reduce((sum, p) => sum + (p.reversed ? 0 : p.amount), 0);
    res.json({
      booking: toBookingDto(booking, collected),
      customer: toCustomerDto(customer),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

r.patch('/bookings/:id/contact', requireAuth, requireRole('owner', 'office'), handleBookingContactUpdate);
r.put('/bookings/:id/contact', requireAuth, requireRole('owner', 'office'), handleBookingContactUpdate);
r.post('/bookings/:id/contact', requireAuth, requireRole('owner', 'office'), handleBookingContactUpdate);
r.patch('/sites/:siteId/bookings/:id/contact', requireAuth, requireRole('owner', 'office'), handleBookingContactUpdate);
r.put('/sites/:siteId/bookings/:id/contact', requireAuth, requireRole('owner', 'office'), handleBookingContactUpdate);
r.post('/sites/:siteId/bookings/:id/contact', requireAuth, requireRole('owner', 'office'), handleBookingContactUpdate);

r.delete('/bookings/:id', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (booking && booking.unitRef) {
      await FlatShopInventory.findOneAndUpdate(
        { siteId: booking.siteId, unitNo: booking.unitRef },
        { status: 'available' }
      );
    }
    await Booking.findByIdAndDelete(req.params.id);
    await Payment.deleteMany({ bookingId: req.params.id });
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const toPaymentDto = (p: any) => ({
  id: p._id.toString(),
  siteId: p.siteId.toString(),
  bookingId: p.bookingId.toString(),
  amount: p.amount,
  mode: p.mode,
  note: p.note,
  date: p.date,
  bankName: p.bankName,
  bankBranch: p.bankBranch,
  refNo: p.refNo,
  reversed: !!p.reversed,
  receiptDeleted: !!p.receiptDeleted,
  receiptSerial: p.receiptSerial,
  chequeDate: p.chequeDate || '',
  createdAt: p.createdAt?.toISOString?.() || new Date().toISOString(),
});

r.get('/bookings/:bookingId/payments', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    const payments = await Payment.find({ bookingId: req.params.bookingId }).sort({ date: -1 });
    res.json({ payments: payments.map(toPaymentDto) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.get('/sites/:siteId/payments', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    const payments = await Payment.find({ siteId: req.params.siteId }).sort({ date: -1 });
    res.json({ payments: payments.map(toPaymentDto) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/bookings/:bookingId/payments', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    const amt = Number(req.body.amount) || 0;
    if (!Number.isFinite(amt) || amt <= 0) {
      res.status(400).json({ error: 'Payment amount must be greater than 0' });
      return;
    }
    const matchedUnit = booking.unitRef
      ? await FlatShopInventory.findOne({ siteId: booking.siteId, unitNo: booking.unitRef })
      : null;
    const totalSaleDeedValue =
      matchedUnit?.saleDeedAmount && matchedUnit.saleDeedAmount > 0
        ? matchedUnit.saleDeedAmount
        : booking.amount || 0;
    if (totalSaleDeedValue > 0) {
      const existingPayments = await Payment.find({ bookingId: booking._id, reversed: { $ne: true } });
      const alreadyCollected = existingPayments.reduce((s, p) => s + (p.amount || 0), 0);
      if (alreadyCollected + amt > totalSaleDeedValue) {
        const remaining = Math.max(0, totalSaleDeedValue - alreadyCollected);
        res.status(400).json({
          error: `Payment exceeds total sale deed value (₹${totalSaleDeedValue.toLocaleString('en-IN')}). Remaining balance is ₹${remaining.toLocaleString('en-IN')}.`,
        });
        return;
      }
    }
    let receiptSerial = req.body.receiptSerial;
    if (typeof receiptSerial !== 'number') {
      const highestPayment = await Payment.findOne({ siteId: booking.siteId, receiptSerial: { $exists: true } }).sort({ receiptSerial: -1 });
      receiptSerial = (highestPayment?.receiptSerial || 0) + 1;
    }
    const payment = await Payment.create({
      ...req.body,
      receiptSerial,
      bookingId: booking._id,
      siteId: booking.siteId,
      createdBy: new Types.ObjectId(req.user!.id),
    });
    res.status(201).json({ payment: toPaymentDto(payment) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.delete('/payments/:id/receipt', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      res.status(404).json({ error: 'Payment not found' });
      return;
    }
    payment.receiptDeleted = true;
    await payment.save();
    res.json({ ok: true, payment: toPaymentDto(payment) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/payments/:id/reverse', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    const payment = await Payment.findById(req.params.id);
    if (!payment) {
      res.status(404).json({ error: 'Payment not found' });
      return;
    }
    payment.reversed = true;
    await payment.save();
    res.json({ ok: true, payment: toPaymentDto(payment) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/receipt-serial', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { scope } = req.body;
    let siteId: any = null;
    if (scope && Types.ObjectId.isValid(scope)) {
      const b = await Booking.findById(scope);
      if (b) siteId = b.siteId;
    }
    const query: any = { receiptSerial: { $exists: true } };
    if (siteId) query.siteId = siteId;
    const highestPayment = await Payment.findOne(query).sort({ receiptSerial: -1 });
    const serial = (highestPayment?.receiptSerial || 0) + 1;
    res.json({ serial });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                         SITE PROGRESS TRACKING                             */
/* -------------------------------------------------------------------------- */

const toProgressDto = (p: any) => ({
  id: p._id.toString(),
  siteId: p.siteId.toString(),
  date: p.date,
  stage: p.stage,
  percentComplete: p.percentComplete,
  notes: p.notes,
  mediaType: p.mediaType || null,
  mediaUri: p.mediaData
    ? `data:${p.mediaType === 'video' ? 'video/mp4' : 'image/jpeg'};base64,${p.mediaData.toString('base64')}`
    : (p.mediaUri || null),
  location: p.location || null,
  createdAt: (p as any).createdAt?.toISOString?.() || new Date().toISOString(),
});

r.get('/sites/:siteId/progress', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const entries = await ProgressEntry.find({ siteId: req.params.siteId }).sort({ date: -1 });
    res.json({ entries: entries.map(toProgressDto) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites/:siteId/progress', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { stage, percentComplete, notes, date, mediaBase64, mediaType, location } = req.body;
    let mediaData: Buffer | null = null;
    if (mediaBase64) {
      const cleanBase64 = mediaBase64.includes(',') ? mediaBase64.split(',')[1] : mediaBase64;
      mediaData = Buffer.from(cleanBase64, 'base64');
    }
    const entry = await ProgressEntry.create({
      siteId: req.params.siteId,
      date: date || todayStr(),
      stage: stage || '',
      percentComplete: Number(percentComplete) || 0,
      notes: notes || '',
      mediaData,
      mediaType: mediaType || (mediaData ? 'image' : null),
      location: location ? {
        latitude: Number(location.latitude),
        longitude: Number(location.longitude),
        accuracy: location.accuracy != null ? Number(location.accuracy) : null,
        address: location.address || null,
      } : null,
      createdBy: new Types.ObjectId(req.user!.id),
    });
    res.status(201).json({ entry: toProgressDto(entry) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.patch('/sites/:siteId/progress/:id', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const update: any = { ...req.body };
    if (req.body.mediaBase64) {
      const clean = req.body.mediaBase64.includes(',') ? req.body.mediaBase64.split(',')[1] : req.body.mediaBase64;
      update.mediaData = Buffer.from(clean, 'base64');
      delete update.mediaBase64;
    }
    const entry = await ProgressEntry.findByIdAndUpdate(req.params.id, update, { new: true });
    res.json({ entry: entry ? toProgressDto(entry) : null });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.delete('/sites/:siteId/progress/:id', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    await ProgressEntry.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                         CUSTOMERS & BROKERS ROUTES                         */
/* -------------------------------------------------------------------------- */

const toCustomerDto = (c: any) => ({
  id: c._id.toString(),
  siteId: c.siteId.toString(),
  name: c.name,
  nameGujarati: c.nameGujarati || '',
  nameEnglish: c.nameEnglish || '',
  phone: c.phone || '',
  email: c.email || '',
  pan: c.pan || '',
  age: c.age || '',
  occupation: c.occupation || '',
  religion: c.religion || '',
  address: c.address || '',
  notes: c.notes || '',
  interest: c.interest || '',
  unitRef: c.unitRef || '',
  inquirySource: c.inquirySource || '',
  sourceDetail: c.sourceDetail || '',
  inquiryStage: c.inquiryStage || 'New',
  budget: c.budget || 0,
  brokerId: c.brokerId || '',
  brokerName: c.brokerName || '',
  brokerAssignedAt: c.brokerAssignedAt || '',
  panProof: c.panProof || '',
  aadhaarProof: c.aadhaarProof || '',
  proofs: c.proofs || [],
  jointBuyers: c.jointBuyers || [],
  agreementNo: c.agreementNo || '',
  agreementDate: c.agreementDate || '',
  status: c.status || 'lead',
  createdAt: c.createdAt?.toISOString?.() || new Date().toISOString(),
  updatedAt: c.updatedAt?.toISOString?.() || new Date().toISOString(),
});

async function syncCustomerBrokerToPipeline(siteId: string, customer: any, booking?: any): Promise<void> {
  const brokers = await Broker.find({ siteId });
  if (!brokers.length) return;
  const custId = customer._id.toString();
  const brokerId = (customer.brokerId || '').trim();
  const brokerName = (customer.brokerName || '').trim().toLowerCase();
  const targetBroker = brokers.find(
    (b) => b._id.toString() === brokerId || (brokerName && b.name.trim().toLowerCase() === brokerName),
  );

  for (const b of brokers) {
    if (targetBroker && b._id.toString() === targetBroker._id.toString()) continue;
    const prevLeads = b.leads || [];
    const filtered = prevLeads.filter((l: any) => !(l.id === custId && !l.deal));
    if (filtered.length !== prevLeads.length) {
      b.leads = filtered;
      b.markModified('leads');
      await b.save();
    }
  }

  if (!targetBroker) return;
  const hasActiveBooking = booking && booking.status !== 'cancelled';
  const stage = hasActiveBooking
    ? 'Won'
    : customer.inquiryStage === 'Lost'
      ? 'Lost'
      : customer.inquiryStage === 'Site visit'
        ? 'Visited'
        : customer.inquiryStage === 'Converted'
          ? 'Won'
          : 'New';

  const rate = (targetBroker as any).commissionPct ?? (targetBroker as any).rate ?? 1;
  const deal = hasActiveBooking
    ? {
        bookingId: booking._id.toString(),
        unit: booking.unitRef || customer.unitRef || '',
        date: todayStr(),
        amount: booking.amount || 0,
        rate,
        commission: round2(((booking.amount || 0) * rate) / 100),
      }
    : undefined;

  const leads = [...(targetBroker.leads || [])];
  const idx = leads.findIndex(
    (l: any) => l.id === custId || (deal && l.deal?.bookingId === deal.bookingId),
  );
  if (idx >= 0) {
    leads[idx] = {
      ...leads[idx],
      name: customer.name || leads[idx].name,
      phone: customer.phone || leads[idx].phone || '',
      interest: customer.interest || customer.unitRef || leads[idx].interest || '',
      stage: leads[idx].deal && !deal ? leads[idx].stage : stage,
      ...(deal ? { deal } : {}),
    };
  } else {
    leads.push({
      id: custId,
      name: customer.name,
      phone: customer.phone || '',
      interest: customer.interest || customer.unitRef || '',
      date: todayStr(),
      stage,
      ...(deal ? { deal } : {}),
    });
  }
  targetBroker.leads = leads;
  targetBroker.markModified('leads');
  await targetBroker.save();
}

const lastExpiryCheck = new Map<string, number>();
const EXPIRY_CHECK_TTL_MS = 5 * 60 * 1000;

async function expireOldLeadBrokers(siteId?: string): Promise<void> {
  const key = siteId || '__all__';
  const now = Date.now();
  const last = lastExpiryCheck.get(key) || 0;
  if (now - last < EXPIRY_CHECK_TTL_MS) return;
  lastExpiryCheck.set(key, now);

  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
  const query: any = {
    $or: [{ brokerId: { $ne: '' } }, { brokerName: { $ne: '' } }],
    status: { $ne: 'booked' },
    inquiryStage: { $ne: 'Converted' },
  };
  if (siteId) query.siteId = siteId;
  const leadsWithBroker = await Customer.find(query);
  for (const lead of leadsWithBroker) {
    const refStr = (lead as any).brokerAssignedAt || (lead as any).createdAt;
    const refDate = refStr ? new Date(refStr) : null;
    if (!refDate || Number.isNaN(refDate.getTime()) || refDate > oneMonthAgo) continue;
    lead.brokerId = '';
    lead.brokerName = '';
    (lead as any).brokerAssignedAt = '';
    await lead.save();
    await syncCustomerBrokerToPipeline(lead.siteId.toString(), lead);
  }
}

r.get('/sites/:siteId/customers', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    await expireOldLeadBrokers(req.params.siteId);
    const customers = await Customer.find({ siteId: req.params.siteId }).sort({ createdAt: -1 });
    res.json({ customers: customers.map(toCustomerDto) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites/:siteId/customers', requireAuth, requireRole('owner', 'office'), async (req: Request, res: Response): Promise<void> => {
  try {
    const hasBroker = Boolean((req.body.brokerId || '').trim() || (req.body.brokerName || '').trim());
    const customer = await Customer.create({
      ...req.body,
      siteId: req.params.siteId,
      brokerAssignedAt: hasBroker ? new Date().toISOString() : '',
    });
    await syncCustomerBrokerToPipeline(req.params.siteId, customer);
    res.status(201).json({ customer: toCustomerDto(customer) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.patch('/customers/:id', requireAuth, requireRole('owner', 'office'), async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await Customer.findById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    const updateBody: any = { ...req.body };
    if (req.body.brokerId !== undefined || req.body.brokerName !== undefined) {
      const nextId = String(req.body.brokerId ?? existing.brokerId ?? '').trim();
      const nextName = String(req.body.brokerName ?? existing.brokerName ?? '').trim();
      if (!nextId && !nextName) {
        updateBody.brokerAssignedAt = '';
      } else if (nextId !== (existing.brokerId || '') || nextName !== (existing.brokerName || '')) {
        updateBody.brokerAssignedAt = new Date().toISOString();
      }
    }
    const customer = await Customer.findByIdAndUpdate(req.params.id, updateBody, { new: true });
    if (!customer) {
      res.status(404).json({ error: 'Customer not found' });
      return;
    }
    const linkedBooking = customer.unitRef
      ? await Booking.findOne({ siteId: customer.siteId, unitRef: customer.unitRef, status: { $ne: 'cancelled' } })
      : null;
    await syncCustomerBrokerToPipeline(customer.siteId.toString(), customer, linkedBooking || undefined);
    res.json({ customer: toCustomerDto(customer) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.delete('/customers/:id', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);
    if (customer) {
      customer.brokerId = '';
      customer.brokerName = '';
      await syncCustomerBrokerToPipeline(customer.siteId.toString(), customer);
    }
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const toBrokerDto = (b: any) => ({
  id: b._id.toString(),
  siteId: b.siteId?.toString?.() || '',
  name: b.name || '',
  firm: b.firm || b.firmName || '',
  phone: b.phone || '',
  rate: b.rate != null ? b.rate : (b.commissionPct != null ? b.commissionPct : 1),
  active: b.active !== false,
  leads: b.leads || [],
  payouts: b.payouts || [],
  firmName: b.firmName || b.firm || '',
  reraNo: b.reraNo || '',
  commissionPct: b.commissionPct != null ? b.commissionPct : (b.rate != null ? b.rate : 1),
  notes: b.notes || '',
});

r.get('/sites/:siteId/monthly-report', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const fromDate = (req.query.fromDate as string) || '';
    const toDate = (req.query.toDate as string) || '';
    const month = (req.query.month as string) || todayStr().slice(0, 7);
    const reportPeriod = fromDate && toDate ? `${fromDate} to ${toDate}` : month;

    const site = await Site.findById(siteId);
    if (!site) {
      res.status(404).json({ error: 'Site not found' });
      return;
    }

    const [
      bookings,
      payments,
      invoices,
      customers,
      brokers,
      progress,
      attendance,
      stockTxs,
      docs,
      inventory,
      materials,
      workers,
    ] = await Promise.all([
      Booking.find({ siteId }),
      Payment.find({ siteId }),
      Invoice.find({ siteId }),
      Customer.find({ siteId }),
      Broker.find({ siteId }),
      ProgressEntry.find({ siteId }),
      Attendance.find({ siteId }),
      StockTx.find({ siteId }).populate('materialId'),
      DocFile.find({ siteId }),
      FlatShopInventory.find({ siteId }),
      Material.find({ siteId }),
      Worker.find({ siteId }),
    ]);

    const reportDate = (v: any) => {
      if (!v) return '';
      const s = typeof v === 'string' ? v : v.toISOString ? v.toISOString() : String(v);
      if (/^\d{2}-\d{2}-\d{4}$/.test(s)) {
        const [day, mon, yr] = s.split('-');
        return `${yr}-${mon}-${day}`;
      }
      if (s.length <= 10) return s;
      const d = new Date(s);
      return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, '0'),
        String(d.getDate()).padStart(2, '0'),
      ].join('-');
    };

    const within = (dateStr: any) => {
      const d = reportDate(dateStr);
      if (!d) return false;
      if (fromDate && toDate) return d >= fromDate && d <= toDate;
      if (fromDate) return d >= fromDate;
      if (toDate) return d <= toDate;
      return d.slice(0, 7) === month;
    };

    const mBookings = bookings.filter((b) => within((b as any).createdAt));
    const mPayments = payments.filter((p) => within(p.date));
    const mInvoices = invoices.filter((i) => within(i.date));
    const mCustomers = customers.filter((c) => within((c as any).createdAt));
    const mProgress = progress.filter((p) => within(p.date));
    const mAttendance = attendance.filter((a) => within(a.date));
    const mStockTxs = stockTxs.filter((t) => within((t as any).createdAt));
    const mDocs = docs.filter((d) => within((d as any).createdAt));

    const totalBookingsValue = mBookings
      .filter((b) => b.status !== 'cancelled')
      .reduce((s, b) => s + b.amount, 0);
    const totalCollections = mPayments.reduce((s, p) => s + p.amount, 0);

    const bookingNameMap = new Map<string, string>();
    for (const b of bookings) {
      bookingNameMap.set(b._id.toString(), b.buyerName);
    }
    const workerNameMap = new Map<string, string>();
    for (const w of workers) {
      workerNameMap.set(w._id.toString(), w.name);
    }

    const fmtCurrency = (n: number) =>
      `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;

    const sections: Array<{ title: string; columns: string[]; rows: string[][] }> = [];
    const addSection = (title: string, columns: string[], rows: string[][]) =>
      sections.push({ title, columns, rows });

    addSection(
      'Bookings',
      ['Date', 'Buyer', 'Unit', 'Status', 'Value'],
      mBookings.map((b) => [
        reportDate((b as any).createdAt),
        b.buyerName,
        b.unitRef,
        b.status,
        fmtCurrency(b.amount),
      ])
    );

    addSection(
      'Payment history',
      ['Date', 'Buyer', 'Method', 'Status', 'Amount'],
      mPayments.map((p) => [
        p.date,
        bookingNameMap.get(p.bookingId.toString()) || '—',
        p.mode,
        'Received',
        fmtCurrency(p.amount),
      ])
    );

    addSection(
      'Invoices',
      ['Date', 'Number', 'Buyer', 'Total'],
      mInvoices.map((i) => [
        i.date,
        i.number,
        bookingNameMap.get(i.bookingId.toString()) || '—',
        fmtCurrency(i.total),
      ])
    );

    addSection(
      'New customers',
      ['Date', 'Customer', 'Phone', 'Interest'],
      mCustomers.map((c) => [
        reportDate((c as any).createdAt),
        c.name,
        c.phone || '—',
        c.interest || '—',
      ])
    );

    addSection(
      'Progress history',
      ['Date', 'Stage', 'Complete', 'Notes'],
      mProgress.map((p) => [p.date, p.stage, `${p.percentComplete}%`, p.notes])
    );

    addSection(
      'Attendance',
      ['Date', 'Worker', 'Status'],
      mAttendance.map((a) => [
        a.date,
        workerNameMap.get(a.workerId.toString()) || '—',
        a.status,
      ])
    );

    addSection(
      'Stock movements',
      ['Date', 'Material', 'Movement', 'Quantity'],
      mStockTxs.map((t: any) => [
        reportDate(t.createdAt),
        t.materialId?.name || 'Removed material',
        t.type,
        String(t.qty),
      ])
    );

    addSection(
      'Uploaded files',
      ['Date', 'File', 'Category'],
      mDocs.map((d: any) => [reportDate(d.createdAt), d.title, d.category])
    );

    addSection(
      'Inventory · current snapshot',
      ['Status', 'Units'],
      ['available', 'booked', 'registered', 'blocked'].map((status) => [
        status,
        String(inventory.filter((u) => u.status === status).length),
      ])
    );

    addSection(
      'Materials · current snapshot',
      ['Material', 'On hand', 'Unit'],
      materials.map((m) => [m.name, String(m.stockQty), m.unit])
    );

    addSection(
      'Workforce · current snapshot',
      ['Worker', 'Trade', 'Status'],
      workers.map((w) => [w.name, w.trade, w.active ? 'Active' : 'Inactive'])
    );

    res.json({
      site: site.name,
      month: reportPeriod,
      metrics: [
        ['Bookings', String(mBookings.length)],
        ['Booked value', fmtCurrency(totalBookingsValue)],
        ['Collections', fmtCurrency(totalCollections)],
      ],
      sections,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const handleBrokerPost = async (req: Request, res: Response): Promise<void> => {
  try {
    let siteId = req.params.siteId || req.body.siteId;
    if (!siteId || siteId === 'undefined') {
      const firstSite = await Site.findOne();
      siteId = firstSite?._id?.toString() || '';
    }
    const body = req.body || {};
    const kind = body.kind;
    const action = body.action;

    if (kind === 'profile') {
      const brokerId = body.brokerId;
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const firm = String(body.firm || body.firmName || '').trim();
      const rate = Number(body.rate != null ? body.rate : body.commissionPct) || 1;
      if (brokerId) {
        await Broker.findByIdAndUpdate(brokerId, { name, phone, firmName: firm, firm, commissionPct: rate, rate });
      } else {
        await Broker.create({ siteId, name, phone, firmName: firm, firm, commissionPct: rate, rate, active: true, leads: [], payouts: [] });
      }
    } else if (kind === 'deleteBroker') {
      if (req.user?.role !== 'owner') {
        res.status(403).json({ error: 'Forbidden: only owner can delete brokers' });
        return;
      }
      await Broker.findByIdAndDelete(body.brokerId);
    } else if (kind === 'toggle') {
      const broker = await Broker.findById(body.brokerId);
      if (broker) {
        (broker as any).active = !(broker as any).active;
        await broker.save();
      }
    } else if (kind === 'lead') {
      const lead = {
        id: new Types.ObjectId().toString(),
        name: String(body.name || '').trim(),
        phone: String(body.phone || '').trim(),
        interest: String(body.interest || '').trim(),
        date: todayStr(),
        stage: 'New',
      };
      await Broker.findByIdAndUpdate(body.brokerId, { $push: { leads: lead } });
    } else if (kind === 'stage') {
      const broker = await Broker.findById(body.brokerId);
      if (broker) {
        broker.leads = (broker.leads || []).map((l: any) => (l.id === body.leadId ? { ...l, stage: body.stage } : l));
        await broker.save();
      }
    } else if (kind === 'convert') {
      const broker = await Broker.findById(body.brokerId);
      const booking = await Booking.findById(body.bookingId);
      if (broker && booking) {
        const rate = (broker as any).commissionPct || (broker as any).rate || 1;
        const deal = {
          bookingId: booking._id.toString(),
          unit: booking.unitRef,
          date: todayStr(),
          amount: booking.amount,
          rate,
          commission: Math.round(booking.amount * rate / 100),
        };
        broker.leads = (broker.leads || []).map((l: any) => (l.id === body.leadId ? { ...l, deal, stage: 'Won' } : l));
        await broker.save();
      }
    } else if (kind === 'unlinkDeal') {
      const broker = await Broker.findById(body.brokerId);
      if (broker) {
        broker.leads = (broker.leads || []).map((l: any) => (l.id === body.leadId ? { ...l, deal: undefined, stage: 'New' } : l));
        await broker.save();
      }
    } else if (kind === 'deleteLead') {
      await Broker.findByIdAndUpdate(body.brokerId, { $pull: { leads: { id: body.leadId } } });
    } else if (kind === 'pay') {
      const payout = {
        id: new Types.ObjectId().toString(),
        date: todayStr(),
        amount: Number(body.amount) || 0,
        reference: String(body.reference || '').trim(),
      };
      await Broker.findByIdAndUpdate(body.brokerId, { $push: { payouts: payout } });
    } else if (kind === 'deletePayout') {
      await Broker.findByIdAndUpdate(body.brokerId, { $pull: { payouts: { id: body.payoutId } } });
    }
    // Also support legacy/alternative action field or direct fields
    else if (action === 'create' || (!action && body.name)) {
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const firmName = String(body.firmName || body.firm || '').trim();
      const commissionPct = Number(body.commissionPct != null ? body.commissionPct : body.rate) || 1;
      await Broker.create({ siteId, name, phone, firmName, firm: firmName, reraNo: body.reraNo || '', commissionPct, rate: commissionPct, active: true, notes: body.notes || '', leads: [], payouts: [] });
    } else if (action === 'update' && body.brokerId) {
      await Broker.findByIdAndUpdate(body.brokerId, {
        name: body.name,
        phone: body.phone,
        firmName: body.firmName || body.firm,
        firm: body.firmName || body.firm,
        commissionPct: body.commissionPct != null ? body.commissionPct : body.rate,
        rate: body.commissionPct != null ? body.commissionPct : body.rate,
        notes: body.notes,
      });
    } else if (action === 'delete' && body.brokerId) {
      if (req.user?.role !== 'owner') {
        res.status(403).json({ error: 'Forbidden: only owner can delete brokers' });
        return;
      }
      await Broker.findByIdAndDelete(body.brokerId);
    } else if (action === 'addLead' && body.brokerId && body.lead) {
      await Broker.findByIdAndUpdate(body.brokerId, { $push: { leads: { ...body.lead, id: new Types.ObjectId().toString() } } });
    }

    const query = siteId ? { siteId } : {};
    const brokers = await Broker.find(query).sort({ name: 1 });
    res.json({ brokers: brokers.map(toBrokerDto) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
};

r.get('/sites/:siteId/brokers', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    await expireOldLeadBrokers(req.params.siteId);
    const brokers = await Broker.find({ siteId: req.params.siteId }).sort({ name: 1 });
    res.json({ brokers: brokers.map(toBrokerDto) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.get('/brokers', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    const siteId = req.query.siteId ? String(req.query.siteId) : undefined;
    await expireOldLeadBrokers(siteId);
    const query = siteId ? { siteId } : {};
    const brokers = await Broker.find(query).sort({ name: 1 });
    res.json({ brokers: brokers.map(toBrokerDto) });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites/:siteId/brokers', requireAuth, requireRole('owner', 'office', 'accountant'), handleBrokerPost);
r.put('/sites/:siteId/brokers', requireAuth, requireRole('owner', 'office', 'accountant'), handleBrokerPost);
r.post('/brokers', requireAuth, requireRole('owner', 'office', 'accountant'), handleBrokerPost);
r.put('/brokers', requireAuth, requireRole('owner', 'office', 'accountant'), handleBrokerPost);
r.patch('/brokers/:id', requireAuth, requireRole('owner', 'office', 'accountant'), handleBrokerPost);
r.delete('/brokers/:id', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    await Broker.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                         DOCUMENTS & INVOICES ROUTES                        */
/* -------------------------------------------------------------------------- */

r.get('/sites/:siteId/invoices', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    const invoices = await Invoice.find({ siteId: req.params.siteId }).sort({ date: -1 });
    res.json({
      invoices: invoices.map((inv) => ({
        id: inv._id.toString(),
        siteId: inv.siteId.toString(),
        bookingId: inv.bookingId.toString(),
        number: inv.number,
        date: inv.date,
        lineItems: inv.lineItems,
        taxPercent: inv.taxPercent,
        subtotal: inv.subtotal,
        total: inv.total,
        amountInWords: inv.amountInWords,
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites/:siteId/invoices', requireAuth, requireRole('owner', 'office', 'accountant'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const { bookingId, taxPercent = 0 } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      res.status(404).json({ error: 'Booking not found' });
      return;
    }
    const subtotal = round2(booking.amount);
    const total = round2(subtotal + (subtotal * taxPercent) / 100);
    const invoice = await Invoice.create({
      siteId,
      bookingId,
      number: `INV-${new Date().getFullYear()}-${Date.now().toString().slice(-4)}`,
      date: todayStr(),
      lineItems: [
        { description: `Sale consideration for Unit ${booking.unitRef}`, qty: 1, rate: subtotal, amount: subtotal },
      ],
      taxPercent,
      subtotal,
      total,
      amountInWords: amountInWords(total),
    });
    res.status(201).json({ invoice });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.get('/sites/:siteId/documents', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const docs = await DocFile.find({ siteId: req.params.siteId }).select('-data').sort({ createdAt: -1 });
    res.json({
      documents: docs.map((d) => ({
        id: d._id.toString(),
        siteId: d.siteId.toString(),
        title: d.title,
        category: d.category,
        mimeType: d.mimeType,
        size: d.size,
        createdAt: (d as any).createdAt?.toISOString?.() || new Date().toISOString(),
      })),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.post('/sites/:siteId/documents', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const { title, category, mimeType, size, base64 } = req.body;
    const buf = Buffer.from(base64 || '', 'base64');
    const doc = await DocFile.create({
      siteId,
      title,
      category: category || 'general',
      mimeType: mimeType || 'application/octet-stream',
      size: size || buf.length,
      data: buf,
      uploadedBy: new Types.ObjectId(req.user!.id),
    });
    res.status(201).json({
      document: {
        id: doc._id.toString(),
        siteId: doc.siteId.toString(),
        title: doc.title,
        category: doc.category,
        mimeType: doc.mimeType,
        size: doc.size,
        createdAt: (doc as any).createdAt?.toISOString?.() || new Date().toISOString(),
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.get('/documents/:id/download', requireAuth, requireRole('owner', 'office', 'supervisor'), async (req: Request, res: Response): Promise<void> => {
  try {
    const doc = await DocFile.findById(req.params.id);
    if (!doc) {
      res.status(404).json({ error: 'Document not found' });
      return;
    }
    res.json({
      title: doc.title,
      mimeType: doc.mimeType,
      size: doc.size,
      base64: doc.data.toString('base64'),
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.delete('/documents/:id', requireAuth, requireRole('owner'), async (req: Request, res: Response): Promise<void> => {
  try {
    await DocFile.findByIdAndDelete(req.params.id);
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/* -------------------------------------------------------------------------- */
/*                               OVERVIEW / KPIS                              */
/* -------------------------------------------------------------------------- */

r.get('/overview', requireAuth, async (_req: Request, res: Response): Promise<void> => {
  try {
    const today = todayStr();
    const [
      totalSites,
      activeSites,
      workers,
      attendanceToday,
      bookings,
      payments,
      materials,
      totalUnits,
      bookedUnits,
    ] = await Promise.all([
      Site.countDocuments(),
      Site.countDocuments({ status: 'active' }),
      Worker.find({ active: true }),
      Attendance.find({ date: today }),
      Booking.find(),
      Payment.find({ reversed: { $ne: true } }),
      Material.find(),
      FlatShopInventory.countDocuments(),
      FlatShopInventory.countDocuments({ status: { $in: ['booked', 'registered'] } }),
    ]);

    const totalWorkers = workers.length;
    const markedAttendance = attendanceToday.length;
    const presentWorkers = attendanceToday.filter((a) => a.status === 'present' || a.status === 'half_day').length;
    const attendancePct = totalWorkers > 0 ? Math.round((presentWorkers / totalWorkers) * 100) : 0;

    const totalBookingsValue = round2(bookings.reduce((sum, b) => sum + (b.amount || 0), 0));
    const totalCollected = round2(payments.reduce((sum, p) => sum + (p.amount || 0), 0));
    const outstanding = round2(Math.max(0, totalBookingsValue - totalCollected));
    const lowStockCount = materials.filter((m) => m.stockQty <= m.reorderLevel).length;

    res.json({
      kpis: {
        totalSites,
        activeSites,
        totalWorkers,
        attendancePct,
        attendanceMarked: markedAttendance,
        totalBookings: bookings.length,
        totalBookingsValue,
        totalCollected,
        outstanding,
        lowStockCount,
        totalUnits,
        bookedUnits,
        occupancyRate: totalUnits > 0 ? round2((bookedUnits / totalUnits) * 100) : 0,
        totalRevenue: totalCollected,
      },
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

r.get('/sites/:siteId/overview', requireAuth, async (req: Request, res: Response): Promise<void> => {
  try {
    const { siteId } = req.params;
    const today = todayStr();
    const site = await Site.findById(siteId);
    if (!site) {
      res.status(404).json({ error: 'Site not found' });
      return;
    }

    const [
      workers,
      attendanceToday,
      progress,
      stockTxList,
      bookings,
      payments,
      materials,
    ] = await Promise.all([
      Worker.find({ siteId, active: true }),
      Attendance.find({ siteId, date: today }),
      ProgressEntry.findOne({ siteId }).sort({ date: -1 }),
      StockTx.find({ siteId }).sort({ createdAt: -1 }).limit(8).populate('materialId'),
      Booking.find({ siteId }).sort({ createdAt: -1 }),
      Payment.find({ siteId }).sort({ createdAt: -1 }),
      Material.find({ siteId }),
    ]);

    const activePayments = payments.filter((p) => !p.reversed);
    const totalCollected = round2(activePayments.reduce((sum, p) => sum + p.amount, 0));
    const totalBookingsValue = round2(bookings.reduce((sum, b) => sum + b.amount, 0));

    const movements = stockTxList.map((tx: any) => ({
      id: tx._id.toString(),
      siteId: tx.siteId.toString(),
      materialId: tx.materialId?._id?.toString() || tx.materialId?.toString(),
      materialName: tx.materialId?.name || '',
      unit: tx.materialId?.unit || '',
      type: tx.type,
      qty: tx.qty,
      note: tx.note,
      createdAt: tx.createdAt?.toISOString?.() || new Date().toISOString(),
    }));

    const recentBookings = bookings.slice(0, 5).map((b) => {
      const collected = activePayments
        .filter((p) => p.bookingId.toString() === b._id.toString())
        .reduce((s, p) => s + p.amount, 0);
      return toBookingDto(b, collected);
    });

    const recentPayments = payments.slice(0, 5).map(toPaymentDto);

    const lowStock = materials
      .filter((m) => m.stockQty <= m.reorderLevel)
      .map((m) => ({
        id: m._id.toString(),
        siteId: m.siteId.toString(),
        name: m.name,
        unit: m.unit,
        stockQty: m.stockQty,
        rate: m.rate,
        reorderLevel: m.reorderLevel,
      }));

    res.json({
      progress: progress
        ? {
          percentComplete: progress.percentComplete,
          stage: progress.stage,
          date: progress.date,
        }
        : null,
      workers: workers.length,
      attendanceToday: {
        present: attendanceToday.filter((a) => a.status === 'present').length,
        half: attendanceToday.filter((a) => a.status === 'half_day').length,
        marked: attendanceToday.length,
      },
      movements,
      bookings: { count: bookings.length, value: totalBookingsValue },
      collected: totalCollected,
      outstanding: round2(Math.max(0, totalBookingsValue - totalCollected)),
      recentBookings,
      recentPayments,
      lowStock,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default r;
