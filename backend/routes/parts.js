import { Router } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import Part from '../models/Part.js';
import { protect } from '../middleware/auth.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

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

router.get('/mine', protect, async (req, res) => {
  res.json(await Part.find({ owner: req.user._id }).sort({ updatedAt: -1 }));
});

router.post('/', protect, async (req, res) => {
  const { name, partNumber, category, quantity, condition, price } = req.body;
  if (!name) return res.status(400).json({ message: 'name is required' });
  const part = await Part.create({
    owner: req.user._id, name, partNumber, category, condition,
    quantity: quantity ?? 1, price: price ?? null,
  });
  res.status(201).json(part);
});

// Excel (.xlsx/.xls) or CSV upload. Form-data field name: "file".
router.post('/upload', protect, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'Attach a file in the "file" field' });
  let rows;
  try {
    const wb = XLSX.read(req.file.buffer, { type: 'buffer' });
    rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { defval: '' });
  } catch {
    return res.status(400).json({ message: 'Could not read that file' });
  }
  const docs = [];
  let skipped = 0;
  for (const row of rows) {
    const name = String(pick(row, 'name')).trim();
    if (!name) { skipped++; continue; }
    const qty = Number(pick(row, 'quantity'));
    const price = Number(pick(row, 'price'));
    docs.push({
      owner: req.user._id,
      name,
      partNumber: String(pick(row, 'partNumber')).trim(),
      category: String(pick(row, 'category')).trim(),
      quantity: Number.isFinite(qty) && qty >= 0 ? qty : 1,
      price: Number.isFinite(price) && price > 0 ? price : null,
      condition: normCondition(pick(row, 'condition')),
    });
  }
  const inserted = docs.length ? await Part.insertMany(docs) : [];
  res.status(201).json({ inserted: inserted.length, skipped });
});

router.put('/:id', protect, async (req, res) => {
  const part = await Part.findOne({ _id: req.params.id, owner: req.user._id });
  if (!part) return res.status(404).json({ message: 'Part not found' });
  for (const f of ['name', 'partNumber', 'category', 'quantity', 'condition', 'price']) {
    if (req.body[f] !== undefined) part[f] = req.body[f];
  }
  await part.save();
  res.json(part);
});

router.delete('/:id', protect, async (req, res) => {
  const part = await Part.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!part) return res.status(404).json({ message: 'Part not found' });
  res.json({ message: 'Deleted' });
});

export default router;
