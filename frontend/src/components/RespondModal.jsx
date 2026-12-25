import { useEffect, useState } from 'react';
import { X, Loader2, Hand, AlertCircle, Package } from 'lucide-react';
import { api } from '../api/client';
import { formatINR } from '../utils/format';
import { UrgencyBadge } from './Badges';

export function RespondModal({ open, requestItem, onClose, onSubmitted }) {
  const [myParts, setMyParts] = useState([]);
  const [loadingParts, setLoadingParts] = useState(false);
  const [selectedPartId, setSelectedPartId] = useState('');
  const [price, setPrice] = useState('');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setSelectedPartId('');
    setPrice('');
    setNote('');
    setError('');

    let active = true;
    setLoadingParts(true);
    api
      .getMyParts()
      .then((parts) => {
        if (!active) return;
        const list = Array.isArray(parts) ? parts : [];
        // Public requests may only link public parts (never blind/private stock).
        setMyParts(list.filter((p) => p.visibility !== 'blind'));
      })
      .catch(() => {
        if (!active) return;
        setMyParts([]);
      })
      .finally(() => {
        if (!active) return;
        setLoadingParts(false);
      });

    return () => {
      active = false;
    };
  }, [open, requestItem?._id]);

  if (!open || !requestItem) return null;

  const handleSelectPart = (e) => {
    const id = e.target.value;
    setSelectedPartId(id);
    if (id) {
      const part = myParts.find((p) => String(p._id) === String(id));
      if (part && part.price !== null && part.price !== undefined && Number(part.price) > 0) {
        setPrice(String(part.price));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    let priceVal = null;
    if (price.trim() !== '') {
      const num = Number(price);
      if (!Number.isFinite(num) || num < 0) {
        setError('Please enter a valid non-negative price or leave blank.');
        return;
      }
      priceVal = num > 0 ? num : null;
    }

    const payload = {
      note: note.trim(),
      price: priceVal,
    };
    if (selectedPartId) {
      payload.partId = selectedPartId;
    }

    setSubmitting(true);
    setError('');
    try {
      await api.respondToRequest(requestItem._id, payload);
      if (onSubmitted) await onSubmitted(requestItem._id);
      onClose();
    } catch (err) {
      setError(err.message || 'Could not send response.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="respond-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Hand className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 id="respond-modal-title" className="text-base font-bold text-slate-900">
                I have this part
              </h2>
              <p className="text-xs text-slate-500">
                Share availability and price with {requestItem.requester?.businessName || 'the requester'}.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* Request summary banner */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">{requestItem.partName}</p>
              <UrgencyBadge urgency={requestItem.urgency} />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
              {requestItem.partNumber && (
                <span className="font-mono font-medium text-slate-700">#{requestItem.partNumber}</span>
              )}
              <span>Qty needed: <strong>{requestItem.quantity}</strong></span>
              {requestItem.requester?.area && <span>{requestItem.requester.area}</span>}
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Optional part picker */}
          <div>
            <label htmlFor="resp-part" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Package className="h-3.5 w-3.5 text-slate-400" />
              Link a part from your stock (optional)
            </label>
            <select
              id="resp-part"
              value={selectedPartId}
              onChange={handleSelectPart}
              disabled={loadingParts}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="">
                {loadingParts
                  ? 'Loading your inventory...'
                  : myParts.length === 0
                    ? 'No parts in your inventory (respond without linking)'
                    : '— Don’t link a specific stock item —'}
              </option>
              {myParts.map((part) => (
                <option key={part._id} value={part._id}>
                  {part.name}
                  {part.partNumber ? ` (${part.partNumber})` : ''} · Qty {part.quantity} ·{' '}
                  {formatINR(part.price)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="resp-price" className="block text-xs font-semibold text-slate-700">
              Offered Unit Price (₹)
            </label>
            <input
              id="resp-price"
              type="number"
              min="0"
              step="any"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Leave blank for Price on request"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 shadow-xs focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div>
            <label htmlFor="resp-note" className="block text-xs font-semibold text-slate-700">
              Availability Note
            </label>
            <textarea
              id="resp-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Ready at counter for immediate pickup. Brand new SKF sealed box."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-xs focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Hand className="h-4 w-4" />}
              Send &ldquo;I Have It&rdquo;
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
