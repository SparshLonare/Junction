import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Warehouse,
  PackageCheck,
  ArrowDownToLine,
  ArrowUpFromLine,
  Loader2,
  AlertCircle,
  RefreshCw,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const POLL_MS = 8000;

export function HubDeskPage() {
  const { user } = useAuth();
  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [dropCode, setDropCode] = useState('');
  const [dropBusy, setDropBusy] = useState(false);
  const [dropFeedback, setDropFeedback] = useState(null);

  const [pickupCode, setPickupCode] = useState('');
  const [pickupBusy, setPickupBusy] = useState(false);
  const [pickupFeedback, setPickupFeedback] = useState(null);

  const mountedRef = useRef(true);

  const loadParcels = useCallback(async ({ silent = false } = {}) => {
    if (!user?.isHub) return;
    if (silent) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await api.getHubParcels();
      if (!mountedRef.current) return;
      setParcels(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      if (!mountedRef.current) return;
      if (!silent) setError(err.message || 'Could not load hub parcels.');
    } finally {
      if (!mountedRef.current) return;
      setLoading(false);
      setRefreshing(false);
    }
  }, [user?.isHub]);

  useEffect(() => {
    mountedRef.current = true;
    if (!user?.isHub) {
      setLoading(false);
      return undefined;
    }
    loadParcels();
    const timer = setInterval(() => loadParcels({ silent: true }), POLL_MS);
    return () => {
      mountedRef.current = false;
      clearInterval(timer);
    };
  }, [user?.isHub, loadParcels]);

  if (!user?.isHub) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
            <div>
              <h1 className="text-lg font-extrabold">Hub Desk Access Restricted</h1>
              <p className="mt-1 text-sm text-amber-900">
                This counter desk is only available to approved neutral broker hub accounts.
              </p>
              <Link
                to="/search"
                className="mt-4 inline-flex items-center rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
              >
                Back to Search
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleDropSubmit = async (e) => {
    e.preventDefault();
    const code = dropCode.trim();
    if (!/^\d{6}$/.test(code)) {
      const msg = 'Enter a valid 6-digit drop-off code.';
      setDropFeedback({ ok: false, text: msg });
      toast.error(msg);
      return;
    }
    setDropBusy(true);
    setDropFeedback(null);
    try {
      const res = await api.confirmHubDrop(code);
      const msg = `Drop-off confirmed: ${res.partName} (Qty ${res.quantity})`;
      setDropFeedback({ ok: true, text: msg });
      setDropCode('');
      toast.success(msg);
      await loadParcels({ silent: true });
    } catch (err) {
      const msg = err.message || 'Invalid drop-off code.';
      setDropFeedback({ ok: false, text: msg });
      toast.error(msg);
    } finally {
      setDropBusy(false);
    }
  };

  const handlePickupSubmit = async (e) => {
    e.preventDefault();
    const code = pickupCode.trim();
    if (!/^\d{6}$/.test(code)) {
      const msg = 'Enter a valid 6-digit pickup code.';
      setPickupFeedback({ ok: false, text: msg });
      toast.error(msg);
      return;
    }
    setPickupBusy(true);
    setPickupFeedback(null);
    try {
      const res = await api.confirmHubPickup(code);
      const msg = `Pickup confirmed: ${res.partName} (Qty ${res.quantity}). Request marked fulfilled.`;
      setPickupFeedback({ ok: true, text: msg });
      setPickupCode('');
      toast.success(msg);
      await loadParcels({ silent: true });
    } catch (err) {
      const msg = err.message || 'Invalid pickup code.';
      setPickupFeedback({ ok: false, text: msg });
      toast.error(msg);
    } finally {
      setPickupBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-orange-700">
            <Warehouse className="h-3.5 w-3.5" />
            Neutral Broker Hub
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900">
            Hub Desk
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Verify 6-digit handoff codes. Company identities and codes are never shown on this list.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadParcels({ silent: false })}
          disabled={loading || refreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading || refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Drop-off & Pickup Verification Forms */}
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <form
          onSubmit={handleDropSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          noValidate
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
              <ArrowDownToLine className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">Confirm drop-off (code)</h2>
              <p className="text-xs text-slate-500">Enter the 6-digit code from the seller.</p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={dropCode}
              onChange={(e) => {
                setDropCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                setDropFeedback(null);
              }}
              placeholder="000000"
              aria-label="Drop-off 6-digit code"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-lg font-bold tracking-[0.2em] text-slate-900 focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
            <button
              type="submit"
              disabled={dropBusy}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-amber-700 disabled:opacity-60"
            >
              {dropBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Drop
            </button>
          </div>

          {dropFeedback && (
            <p
              className={`mt-3 flex items-start gap-1.5 rounded-lg px-3 py-2 text-xs font-medium ${
                dropFeedback.ok
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {dropFeedback.ok ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              <span>{dropFeedback.text}</span>
            </p>
          )}
        </form>

        <form
          onSubmit={handlePickupSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
          noValidate
        >
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
              <ArrowUpFromLine className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900">Confirm pickup (code)</h2>
              <p className="text-xs text-slate-500">Enter the 6-digit code from the buyer.</p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={pickupCode}
              onChange={(e) => {
                setPickupCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                setPickupFeedback(null);
              }}
              placeholder="000000"
              aria-label="Pickup 6-digit code"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-lg font-bold tracking-[0.2em] text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <button
              type="submit"
              disabled={pickupBusy}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {pickupBusy && <Loader2 className="h-4 w-4 animate-spin" />}
              Confirm Pickup
            </button>
          </div>

          {pickupFeedback && (
            <p
              className={`mt-3 flex items-start gap-1.5 rounded-lg px-3 py-2 text-xs font-medium ${
                pickupFeedback.ok
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border border-red-200 bg-red-50 text-red-700'
              }`}
            >
              {pickupFeedback.ok ? (
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              )}
              <span>{pickupFeedback.text}</span>
            </p>
          )}
        </form>
      </div>

      {/* Expected Parcels List */}
      <section className="mt-6">
        <h2 className="mb-3 text-lg font-extrabold text-slate-900">
          Expected &amp; Held Parcels ({parcels.length})
        </h2>

        {error && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && !error ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-14">
            <Loader2 className="h-7 w-7 animate-spin text-orange-600" />
          </div>
        ) : parcels.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <PackageCheck className="mx-auto h-10 w-10 text-slate-400" />
            <p className="mt-3 text-base font-bold text-slate-800">No parcels assigned yet</p>
            <p className="mt-1 text-sm text-slate-500">
              When buyers choose this hub for an anonymous Blind Match handoff, expected items will appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="divide-y divide-slate-100">
              {parcels.map((parcel) => {
                const isDropped = parcel.status === 'dropped';
                return (
                  <div
                    key={parcel._id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">{parcel.partName}</p>
                      <p className="mt-0.5 font-mono text-xs text-slate-600">
                        Qty: {parcel.quantity}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                        isDropped
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isDropped ? 'bg-emerald-500' : 'bg-amber-500'
                        }`}
                      />
                      {isDropped ? 'Ready for pickup' : 'Awaiting drop-off'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
