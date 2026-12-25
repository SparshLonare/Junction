import { Router } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import Part from '../models/Part.js';
import { protect } from '../middleware/auth.js';
import { notifyWatchersForPart } from '../utils/notify.js';

const router = Router();
const ALLOWED_UPLOAD_EXTS = ['.xlsx', '.xls', '.csv'];
const MAX_UPLOAD_ROWS = 5000;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter(req, file, cb) {
    const name = String(file.originalname || '').toLowerCase();
    const ok = ALLOWED_UPLOAD_EXTS.some((ext) => name.endsWith(ext));
    if (!ok) {
      const err = new Error('Only .xlsx, .xls, and .csv files are allowed');
      err.status = 400;
      return cb(err, false);
    }
    return cb(null, true);
  },
});

const ALIASES = {
  name: ['name', 'partname', 'part', 'item', 'itemname', 'description', 'material'],
  partNumber: ['partnumber', 'partno', 'partcode', 'code', 'pn', 'modelno', 'sku'],
  quantity: ['quantity', 'qty', 'stock', 'available'],
  price: ['price', 'rate', 'unitprice', 'cost'],
  category: ['category', 'type', 'group'],
  condition: ['condition', 'status'],
};
const clean = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');

function pick(row, field) {
  for (const key of Object.keys(row)) {
    if (ALIASES[field].includes(clean(key)) && row[key] !== '') return row[key];
  }
  return '';
}

function normCondition(v) {
  const s = String(v).toLowerCase();
  if (s.includes('refurb')) return 'refurbished';
  if (s.includes('used') || s.includes('second')) return 'used';
  return 'new';
}

const VALID_VISIBILITIES = ['public', 'blind'];

function parseVisibility(v, fallback = 'public') {
  if (v === undefined || v === null || String(v).trim() === '') return { ok: true, value: fallback };
  const cleanVal = String(v).trim().toLowerCase();
  if (!VALID_VISIBILITIES.includes(cleanVal)) {
    return { ok: false, message: 'visibility must be public or blind' };
  }
  return { ok: true, value: cleanVal };
}

router.get('/mine', protect, async (req, res) => {
  res.json(await Part.find({ owner: req.user._id }).sort({ updatedAt: -1 }));
});

router.post('/', protect, async (req, res) => {
  const { name, partNumber, category, quantity, condition, price, visibility } = req.body || {};
  if (!name) return res.status(400).json({ message: 'name is required' });
  const vis = parseVisibility(visibility, 'public');
  if (!vis.ok) return res.status(400).json({ message: vis.message });
  const part = await Part.create({
    owner: req.user._id,
    name,
    partNumber,
    category,
    condition,
    quantity: quantity ?? 1,
    price: price ?? null,
    visibility: vis.value,
  });
  if (part.quantity > 0) {
    void notifyWatchersForPart(part, req.user);
  }
  res.status(201).json(part);
});

// Excel (.xlsx/.xls) or CSV upload. Form-data field name: "file". Optional text field: "visibility" ('public'|'blind').
router.post('/upload', protect, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Attach a file in the "file" field' });
  const vis = parseVisibility(req.body?.visibility, 'public');
  if (!vis.ok) return res.status(400).json({ message: vis.message });
  let rows;
  try {
    const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
    if (!wb.SheetNames.length) {
      return res.status(400).json({ message: 'That file does not contain any sheets' });
    }
    rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  } catch {
    return res.status(400).json({ message: 'Could not read that file' });
  }
  if (rows.length > MAX_UPLOAD_ROWS) {
    return res.status(400).json({ message: `Too many rows (max ${MAX_UPLOAD_ROWS} per upload)` });
  }
  const docs = [];
  let skipped = 0;
  for (const row of rows) {
    const name = String(pick(row, 'name')).trim();
    if (!name) { skipped++; continue; }
    const rawQty = pick(row, 'quantity');
    const qty = String(rawQty).trim() === '' ? 1 : Number(rawQty);
    const rawPrice = pick(row, 'price');
    const price = String(rawPrice).trim() === '' ? NaN : Number(rawPrice);
    docs.push({
      owner: req.user._id,
      name,
      partNumber: String(pick(row, 'partNumber')).trim(),
      category: String(pick(row, 'category')).trim(),
      quantity: Number.isFinite(qty) && qty >= 0 ? Math.floor(qty) : 1,
      price: Number.isFinite(price) && price > 0 ? price : null,
      condition: normCondition(pick(row, 'condition')),
      visibility: vis.value,
    });
  }
  const inserted = docs.length ? await Part.insertMany(docs) : [];
  const watchTargets = inserted.filter((p) => p.quantity > 0).slice(0, 200);
  if (watchTargets.length > 0) {
    setImmediate(async () => {
      for (const p of watchTargets) {
        await notifyWatchersForPart(p, req.user);
      }
    });
  }
  res.status(201).json({ inserted: inserted.length, skipped });
});

router.put('/:id', protect, async (req, res) => {
  const part = await Part.findOne({ _id: req.params.id, owner: req.user._id });
  if (!part) return res.status(404).json({ message: 'Part not found' });
  const body = req.body || {};
  if (body.visibility !== undefined) {
    const vis = parseVisibility(body.visibility);
    if (!vis.ok) return res.status(400).json({ message: vis.message });
    part.visibility = vis.value;
  }
  const prevQty = part.quantity;
  const prevName = part.name;
  const prevPartNumber = part.partNumber;
  for (const f of ['name', 'partNumber', 'category', 'quantity', 'condition', 'price']) {
    if (body[f] !== undefined) part[f] = body[f];
  }
  await part.save();

  const becameAvailable = prevQty === 0 && part.quantity > 0;
  const detailsChanged = part.name !== prevName || part.partNumber !== prevPartNumber;
  if (part.quantity > 0 && (becameAvailable || detailsChanged)) {
    void notifyWatchersForPart(part, req.user);
  }
  res.json(part);
});

router.delete('/:id', protect, async (req, res) => {
  const part = await Part.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!part) return res.status(404).json({ message: 'Part not found' });
  res.json({ message: 'Deleted' });
});

export default router;
