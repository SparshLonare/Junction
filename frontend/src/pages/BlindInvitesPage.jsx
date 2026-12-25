import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  EyeOff,
  Lock,
  MapPin,
  Package,
  Clock,
  Loader2,
  AlertCircle,
  RefreshCw,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { formatDateTime, formatINR, formatRelativeTime } from '../utils/format';
import { BlindStatusBadge, UrgencyBadge } from '../components/Badges';
import { HandoffTracker } from '../components/HandoffTracker';

const POLL_MS = 8000;

function OfferModal({ invite, onClose, onSubmitted }) {
  const maxQty = Math.max(
    1,
    Math.min(invite?.part?.quantity || 1, invite?.request?.quantity || 1)
  );
  const [price, setPrice] = useState(
    invite?.offer?.price != null ? String(invite.offer.price) : ''
  );
  const [quantity, setQuantity] = useState(
    invite?.offer?.quantity != null ? String(invite.offer.quantity) : String(maxQty)
  );
  const [note, setNote] = useState(invite?.offer?.note || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!invite) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const pNum = Number(price);
    if (price.trim() === '' || !Number.isFinite(pNum) || pNum <= 0) {
      setError('Please enter a valid unit price greater than 0.');
      return;
    }
    const qNum = Number(quantity);
    if (
      quantity.trim() === '' ||
      !Number.isInteger(qNum) ||
      qNum < 1 ||
      qNum > maxQty
    ) {
      setError(`Quantity must be a whole number between 1 and ${maxQty}.`);
      return;
    }
    const cleanNote = note.trim();
    if (cleanNote.length > 300) {
      setError('Note must be 300 characters or fewer.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await api.submitBlindOffer(invite._id, {
        price: pNum,
        quantity: qNum,
        note: cleanNote,
      });
      toast.success(invite.offer ? 'Anonymous offer updated' : 'Anonymous offer sent');
      await onSubmitted();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not submit offer.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="blind-offer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-orange-400">
              <Lock className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 id="blind-offer-title" className="text-base font-bold text-slate-900">
                {invite.offer ? 'Update Anonymous Offer' : 'Make Anonymous Offer'}
              </h2>
              <p className="text-xs text-slate-500">
                The requester will only see a random alias (Holder-XXXX).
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

        <form onSubmit={handleSubmit} className="space-y-4 p-5" noValidate>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
            <p className="text-sm font-bold text-slate-900">{invite.request?.partName}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-slate-600">
              {invite.request?.partNumber && (
                <span className="font-mono font-medium text-slate-700">
                  #{invite.request.partNumber}
                </span>
              )}
              <span>Requested qty: <strong>{invite.request?.quantity}</strong></span>
              <span>Your stock qty: <strong>{invite.part?.quantity}</strong></span>
              <span>{invite.distanceBand}</span>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="blind-offer-price" className="block text-xs font-semibold text-slate-700">
                Unit Price (₹) <span className="text-red-500">*</span>
              </label>
              <input
                id="blind-offer-price"
                type="number"
                min="0.01"
                step="any"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g., 950"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="blind-offer-qty" className="block text-xs font-semibold text-slate-700">
                Offer Quantity (1–{maxQty}) <span className="text-red-500">*</span>
              </label>
              <input
                id="blind-offer-qty"
                type="number"
                min="1"
                max={maxQty}
                step="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="blind-offer-note" className="block text-xs font-semibold text-slate-700">
                Note <span className="text-slate-400">(optional)</span>
              </label>
              <span className="text-[11px] font-mono text-slate-400">{note.length}/300</span>
            </div>
            <textarea
              id="blind-offer-note"
              rows={3}
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g., Sealed box, ready to drop at hub within 2 hours."
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
            <p className="mt-1 text-[11px] text-amber-700">
              Do not include your company name, phone number, or address.
            </p>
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
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {invite.offer ? 'Update Offer' : 'Send Anonymous Offer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function BlindInvitesPage() {
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [activeInvite, setActiveInvite] = useState(null);
  const [decliningId, setDecliningId] = useState('');
  const mountedRef = useRef(true);

  const loadInvites = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await api.getBlindInvites();
      if (!mountedRef.current) return;
      setInvites(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      if (!mountedRef.current) return;
      if (!silent) {
        setError(err.message || 'Could not load blind invites.');
      }
    } finally {
      if (!mountedRef.current) return;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    loadInvites();
    const id = setInterval(() => loadInvites({ silent: true }), POLL_MS);
    return () => {
      mountedRef.current = false;
      clearInterval(id);
    };
  }, [loadInvites]);

  const handleDecline = async (inviteId) => {
    setDecliningId(inviteId);
    try {
      await api.declineBlindInvite(inviteId);
      toast.success('Invite declined');
      await loadInvites({ silent: true });
    } catch (err) {
      toast.error(err.message || 'Could not decline invite.');
    } finally {
      setDecliningId('');
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-700">
            <Lock className="h-3 w-3 text-orange-600" />
            Competitor-Safe Brokered Exchange
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900">
            Blind Invites
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Anonymous requests matching your private stock. Neither side sees the other&apos;s identity. Auto-refreshes every 8s.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadInvites({ silent: false })}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading || refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">Could not load blind invites</p>
            <p className="mt-0.5">{error}</p>
            <button
              type="button"
              onClick={() => loadInvites()}
              className="mt-2 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-bold text-white"
            >
              Retry
            </button>
          </div>
        </div>
      )}

      {loading && !error && (
        <div className="mt-5 flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
        </div>
      )}

      {!loading && !error && invites.length === 0 && (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <EyeOff className="mx-auto h-11 w-11 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">No blind invites yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            When an anonymous request matches any of your private (competitor-safe) stock within 50 km, it will appear here.
          </p>
          <Link
            to="/inventory"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800"
          >
            <Package className="h-4 w-4" />
            Manage Private Stock
          </Link>
        </div>
      )}

      {!loading && !error && invites.length > 0 && (
        <div className="mt-5 space-y-4">
          {invites.map((inv) => {
            const req = inv.request || {};
            const part = inv.part || {};
            const canAct =
              ['invited', 'offered'].includes(inv.status) &&
              ['open', 'matched'].includes(req.status);
            const isAcceptedFlow = ['accepted', 'dropped', 'completed'].includes(inv.status);

            return (
              <article
                key={inv._id}
                className={`rounded-2xl border bg-white p-4 shadow-xs sm:p-5 ${
                  inv.status === 'accepted' || inv.status === 'dropped'
                    ? 'border-emerald-300 ring-1 ring-emerald-100'
                    : req.urgency === 'critical' && canAct
                      ? 'border-red-200 ring-1 ring-red-100'
                      : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <UrgencyBadge urgency={req.urgency} />
                    <BlindStatusBadge status={inv.status} />
                    <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      <MapPin className="h-3 w-3 text-orange-600" />
                      {inv.distanceBand || 'Nearby'}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    Invited {formatRelativeTime(inv.createdAt)}
                  </span>
                </div>

                <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-extrabold text-slate-900">{req.partName}</h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      {req.partNumber && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-medium text-slate-700">
                          #{req.partNumber}
                        </span>
                      )}
                      <span>
                        Qty requested: <strong className="font-mono text-slate-900">{req.quantity}</strong>
                      </span>
                      {req.neededBy && (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                          <Clock className="h-3 w-3" />
                          By {formatDateTime(req.neededBy)}
                        </span>
                      )}
                    </div>

                    {/* Holder's own matching private part */}
                    {part.name && (
                      <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                        <Lock className="h-3.5 w-3.5 text-slate-500" />
                        <span>
                          Your matching stock: <strong className="text-slate-900">{part.name}</strong>
                        </span>
                        {part.partNumber && (
                          <span className="font-mono text-slate-600">#{part.partNumber}</span>
                        )}
                        <span className="font-mono font-semibold text-emerald-700">
                          Qty {part.quantity}
                        </span>
                      </div>
                    )}

                    {/* Submitted offer summary */}
                    {inv.offer && (
                      <div className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/50 px-3.5 py-2.5 text-xs text-indigo-950">
                        <p className="font-bold">
                          Your offer: {formatINR(inv.offer.price)} / unit · Qty {inv.offer.quantity}
                        </p>
                        {inv.offer.note && (
                          <p className="mt-1 text-indigo-900">{inv.offer.note}</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  {canAct && (
                    <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-slate-100 pt-3 md:border-t-0 md:pt-0">
                      <button
                        type="button"
                        onClick={() => setActiveInvite(inv)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white transition hover:bg-slate-800"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {inv.offer ? 'Update Offer' : 'Make Offer'}
                      </button>
                      <button
                        type="button"
                        disabled={decliningId === inv._id}
                        onClick={() => handleDecline(inv._id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:opacity-60"
                      >
                        {decliningId === inv._id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" />
                        )}
                        Decline
                      </button>
                    </div>
                  )}

                  {!canAct && !isAcceptedFlow && inv.status !== 'declined' && inv.status !== 'rejected' && (
                    <span className="text-xs font-medium text-slate-500">
                      Request is {req.status}
                    </span>
                  )}
                </div>

                {/* Hub details + Copyable Drop Code after acceptance */}
                {isAcceptedFlow && (
                  <HandoffTracker
                    status={inv.status}
                    hub={inv.hub}
                    codeLabel="Your Drop-Off Code"
                    code={inv.dropCode}
                  />
                )}
              </article>
            );
          })}
        </div>
      )}

      <OfferModal
        invite={activeInvite}
        onClose={() => setActiveInvite(null)}
        onSubmitted={() => loadInvites({ silent: true })}
      />
    </div>
  );
}
