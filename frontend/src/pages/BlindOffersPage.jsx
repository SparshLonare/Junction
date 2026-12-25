import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Lock,
  Loader2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  Warehouse,
  MapPin,
  X,
  Phone,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { formatINR, formatRelativeTime } from '../utils/format';
import {
  AnonymousBadge,
  BlindStatusBadge,
  ConditionBadge,
  StatusBadge,
  UrgencyBadge,
} from '../components/Badges';
import { HandoffTracker } from '../components/HandoffTracker';

const POLL_MS = 8000;

function HubPickerModal({ offer, onClose, onAccepted }) {
  const [hubs, setHubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedHubId, setSelectedHubId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!offer) return undefined;
    let active = true;
    setLoading(true);
    setError('');
    setSelectedHubId('');
    api
      .getBlindHubs()
      .then((list) => {
        if (!active) return;
        const arr = Array.isArray(list) ? list : [];
        setHubs(arr);
        if (arr.length === 1) setSelectedHubId(arr[0]._id);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Could not load broker hubs.');
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [offer]);

  if (!offer) return null;

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!selectedHubId) {
      setError('Please select a pickup hub.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await api.acceptBlindOffer(offer._id, selectedHubId);
      toast.success(`Accepted offer from ${offer.alias}! Your pickup code is ready.`);
      await onAccepted();
      onClose();
    } catch (err) {
      setError(err.message || 'Could not accept offer.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hub-picker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
              <Warehouse className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 id="hub-picker-title" className="text-base font-bold text-slate-900">
                Choose a Neutral Broker Hub
              </h2>
              <p className="text-xs text-slate-500">
                Accepting {offer.alias} · {formatINR(offer.price)} × {offer.quantity}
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

        <form onSubmit={handleConfirm} className="space-y-4 p-5">
          <p className="text-xs leading-relaxed text-slate-600">
            The seller drops the part at this hub using a private drop code. You collect it using a separate pickup code. Neither company sees the other&apos;s identity.
          </p>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-orange-600" />
            </div>
          ) : hubs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-center text-xs text-slate-600">
              No active broker hubs are available right now.
            </p>
          ) : (
            <div className="space-y-2.5">
              {hubs.map((hub) => {
                const selected = selectedHubId === hub._id;
                return (
                  <label
                    key={hub._id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-3.5 transition ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50/50 ring-2 ring-emerald-500/15'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="hubId"
                      value={hub._id}
                      checked={selected}
                      onChange={() => setSelectedHubId(hub._id)}
                      className="mt-0.5 h-4 w-4 text-emerald-600 focus:ring-emerald-500"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900">{hub.businessName}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600">
                        {hub.area && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-orange-600" />
                            {hub.area}
                          </span>
                        )}
                        {hub.phone && (
                          <span className="inline-flex items-center gap-1 font-mono">
                            <Phone className="h-3 w-3 text-slate-400" />
                            {hub.phone}
                          </span>
                        )}
                      </div>
                    </div>
                  </label>
                );
              })}
            </div>
          )}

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
              disabled={submitting || loading || !selectedHubId}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              Accept &amp; Generate Pickup Code
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function BlindOffersPage() {
  const { id } = useParams();
  const [requestInfo, setRequestInfo] = useState(null);
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [acceptingOffer, setAcceptingOffer] = useState(null);
  const mountedRef = useRef(true);

  const loadOffers = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const data = await api.getBlindOffers(id);
        if (!mountedRef.current) return;
        setRequestInfo(data?.request || null);
        setOffers(Array.isArray(data?.offers) ? data.offers : []);
        setError('');
      } catch (err) {
        if (!mountedRef.current) return;
        if (!silent) {
          setError(err.message || 'Could not load anonymous offers.');
        }
      } finally {
        if (!mountedRef.current) return;
        setLoading(false);
        setRefreshing(false);
      }
    },
    [id]
  );

  useEffect(() => {
    mountedRef.current = true;
    loadOffers();
    const timer = setInterval(() => loadOffers({ silent: true }), POLL_MS);
    return () => {
      mountedRef.current = false;
      clearInterval(timer);
    };
  }, [loadOffers]);

  const hasAcceptedOffer = offers.some((o) =>
    ['accepted', 'dropped', 'completed'].includes(o.status)
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
          <p className="text-sm font-medium text-slate-600">Loading anonymous offers...</p>
        </div>
      </div>
    );
  }

  if (error || !requestInfo) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
            <div>
              <h1 className="text-lg font-extrabold">Unable to load anonymous offers</h1>
              <p className="mt-1 text-sm">{error || 'Anonymous request not found.'}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to="/requests/mine"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to My Requests
                </Link>
                <button
                  type="button"
                  onClick={() => loadOffers()}
                  className="rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-800"
                >
                  Retry
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to="/requests/mine"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" />
            My Requests
          </Link>
          <span className="text-slate-300">/</span>
          <Link
            to={`/requests/${requestInfo._id}`}
            className="text-sm font-semibold text-slate-600 hover:text-slate-900"
          >
            Request Details
          </Link>
        </div>
        <button
          type="button"
          onClick={() => loadOffers({ silent: false })}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Request Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <AnonymousBadge />
          <UrgencyBadge urgency={requestInfo.urgency} />
          <StatusBadge status={requestInfo.status} />
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
          {requestInfo.partName}
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
          {requestInfo.partNumber && (
            <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
              #{requestInfo.partNumber}
            </span>
          )}
          <span>
            Quantity needed: <strong className="font-mono text-slate-900">{requestInfo.quantity}</strong>
          </span>
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Auto-refreshes every 8 seconds. Holder identities remain hidden throughout the exchange.
        </p>
      </section>

      {/* Offers List */}
      <section className="mt-6">
        <h2 className="mb-3 text-lg font-extrabold text-slate-900">
          Anonymous Offers ({offers.length})
        </h2>

        {offers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Lock className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-3 text-base font-bold text-slate-800">No offers yet</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              Your anonymous request was routed. You will see offers here if a holder chooses to respond.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {offers.map((offer) => {
              const isAcceptedFlow = ['accepted', 'dropped', 'completed'].includes(offer.status);
              const canAccept =
                offer.status === 'offered' &&
                !hasAcceptedOffer &&
                ['open', 'matched'].includes(requestInfo.status);

              return (
                <article
                  key={offer._id}
                  className={`rounded-2xl border bg-white p-4 shadow-xs sm:p-5 ${
                    isAcceptedFlow
                      ? 'border-emerald-300 ring-1 ring-emerald-100'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-base font-extrabold text-slate-900">
                          <Lock className="h-4 w-4 text-orange-600" />
                          {offer.alias}
                        </span>
                        <BlindStatusBadge status={offer.status} />
                        <ConditionBadge condition={offer.condition} />
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span>
                          Offered qty:{' '}
                          <strong className="font-mono text-slate-900">{offer.quantity}</strong>
                        </span>
                        <span>
                          Total:{' '}
                          <strong className="font-mono text-slate-900">
                            {formatINR(Number(offer.price) * Number(offer.quantity))}
                          </strong>
                        </span>
                        <span>Offered {formatRelativeTime(offer.offeredAt || offer.createdAt)}</span>
                      </div>

                      {offer.note && (
                        <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800">
                          {offer.note}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-col gap-3 border-t border-slate-100 pt-3 sm:items-end sm:border-t-0 sm:pt-0">
                      <div className="sm:text-right">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Unit price
                        </p>
                        <p className="mt-0.5 text-xl font-extrabold text-slate-900 tabular-nums">
                          {formatINR(offer.price)}
                        </p>
                      </div>

                      {canAccept && (
                        <button
                          type="button"
                          onClick={() => setAcceptingOffer(offer)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Accept
                        </button>
                      )}
                    </div>
                  </div>

                  {isAcceptedFlow && (
                    <HandoffTracker
                      status={offer.status}
                      hub={offer.hub}
                      codeLabel="Your Pickup Code"
                      code={offer.pickupCode}
                    />
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      <HubPickerModal
        offer={acceptingOffer}
        onClose={() => setAcceptingOffer(null)}
        onAccepted={() => loadOffers({ silent: true })}
      />
    </div>
  );
}
