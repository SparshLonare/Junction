import { useEffect, useState } from 'react';
import { X, Loader2, Package, AlertCircle, Lock } from 'lucide-react';
import { VALID_CONDITIONS } from '../utils/format';

const EMPTY_FORM = {
  name: '',
  partNumber: '',
  category: '',
  quantity: '1',
  condition: 'new',
  price: '',
  visibility: 'public',
};

const SUGGESTED_CATEGORIES = [
  'Bearings',
  'Belts',
  'Sensors',
  'Valves',
  'Pneumatics',
  'Electrical',
  'Seals',
  'Couplings',
  'Hydraulics',
  'Motors',
  'Fasteners',
];

export function PartFormModal({ open, initialPart, onClose, onSave }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isEdit = Boolean(initialPart?._id);

  useEffect(() => {
    if (!open) return;
    if (initialPart) {
      setForm({
        name: initialPart.name || '',
        partNumber: initialPart.partNumber || '',
        category: initialPart.category || '',
        quantity: initialPart.quantity !== undefined && initialPart.quantity !== null ? String(initialPart.quantity) : '0',
        condition: VALID_CONDITIONS.includes(initialPart.condition) ? initialPart.condition : 'new',
        price: initialPart.price !== undefined && initialPart.price !== null ? String(initialPart.price) : '',
        visibility: initialPart.visibility === 'blind' ? 'blind' : 'public',
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setError('');
  }, [open, initialPart]);

  if (!open) return null;

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    if (!name) {
      setError('Part name is required.');
      return;
    }

    const qtyNum = form.quantity.trim() === '' ? 1 : Number(form.quantity);
    if (!Number.isFinite(qtyNum) || qtyNum < 0) {
      setError('Quantity must be 0 or greater.');
      return;
    }

    if (!VALID_CONDITIONS.includes(form.condition)) {
      setError('Condition must be new, used, or refurbished.');
      return;
    }

    let priceVal = null;
    if (form.price.trim() !== '') {
      const pNum = Number(form.price);
      if (!Number.isFinite(pNum) || pNum < 0) {
        setError('Price must be a valid non-negative number (or leave blank for Price on request).');
        return;
      }
      priceVal = pNum > 0 ? pNum : null;
    }

    const payload = {
      name,
      partNumber: form.partNumber.trim(),
      category: form.category.trim(),
      quantity: Math.floor(qtyNum),
      condition: form.condition,
      price: priceVal,
      visibility: form.visibility === 'blind' ? 'blind' : 'public',
    };

    setSaving(true);
    setError('');
    try {
      await onSave(payload);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not save part.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="part-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-orange-500">
              <Package className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 id="part-modal-title" className="text-base font-bold text-slate-900">
                {isEdit ? 'Edit Part' : 'Add Part to Stock'}
              </h2>
              <p className="text-xs text-slate-500">
                {isEdit ? 'Update availability, condition, or pricing.' : 'Parts with qty > 0 appear in nearby searches.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="part-name" className="block text-xs font-semibold text-slate-700">
              Part Name <span className="text-red-500">*</span>
            </label>
            <input
              id="part-name"
              type="text"
              value={form.name}
              onChange={handleChange('name')}
              placeholder="e.g., Bearing 6204 2RS"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="part-number" className="block text-xs font-semibold text-slate-700">
                Part Number / SKU
              </label>
              <input
                id="part-number"
                type="text"
                value={form.partNumber}
                onChange={handleChange('partNumber')}
                placeholder="e.g., 6204-2RS"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>

            <div>
              <label htmlFor="part-category" className="block text-xs font-semibold text-slate-700">
                Category
              </label>
              <input
                id="part-category"
                type="text"
                list="part-categories-list"
                value={form.category}
                onChange={handleChange('category')}
                placeholder="e.g., Bearings"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              <datalist id="part-categories-list">
                {SUGGESTED_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="part-qty" className="block text-xs font-semibold text-slate-700">
                Quantity <span className="text-red-500">*</span>
              </label>
              <input
                id="part-qty"
                type="number"
                min="0"
                step="1"
                value={form.quantity}
                onChange={handleChange('quantity')}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              {Number(form.quantity) === 0 && (
                <p className="mt-1 text-[11px] text-amber-700">Hidden from search when 0</p>
              )}
            </div>

            <div>
              <label htmlFor="part-condition" className="block text-xs font-semibold text-slate-700">
                Condition
              </label>
              <select
                id="part-condition"
                value={form.condition}
                onChange={handleChange('condition')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              >
                <option value="new">New</option>
                <option value="refurbished">Refurbished</option>
                <option value="used">Used</option>
              </select>
            </div>

            <div>
              <label htmlFor="part-price" className="block text-xs font-semibold text-slate-700">
                Unit Price (₹)
              </label>
              <input
                id="part-price"
                type="number"
                min="0"
                step="any"
                value={form.price}
                onChange={handleChange('price')}
                placeholder="On request"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>

          {/* Private (competitor-safe) toggle */}
          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 transition hover:border-slate-300">
            <div className="min-w-0">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Lock className="h-3.5 w-3.5 text-orange-600" />
                Private (competitor-safe)
              </span>
              <p className="mt-0.5 text-[11px] text-slate-600">
                Hidden from public search. Only routed anonymously through Blind Match invites.
              </p>
            </div>
            <input
              type="checkbox"
              checked={form.visibility === 'blind'}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  visibility: e.target.checked ? 'blind' : 'public',
                }))
              }
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
            />
          </label>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? 'Save Changes' : 'Add Part'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
