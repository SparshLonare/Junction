import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Radar,
  Hand,
  CheckCircle2,
  Building2,
  MapPin,
  Clock,
  Loader2,
  AlertCircle,
  RefreshCw,
  ChevronRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { formatDateTime, formatRelativeTime } from '../utils/format';
import { DistanceBadge, RoleBadge, UrgencyBadge } from '../components/Badges';
import { ContactButtons } from '../components/ContactButtons';
import { RespondModal } from '../components/RespondModal';

const RADIUS_OPTIONS = [
  { value: '5', label: '5 km' },
  { value: '10', label: '10 km' },
  { value: '25', label: '25 km' },
  { value: '50', label: '50 km' },
  { value: '100', label: '100 km' },
  { value: '0', label: 'All Nagpur / Anywhere' },
];

export function NearbyRequestsPage() {
  const [radius, setRadius] = useState('50');
  const [areaFilter, setAreaFilter] = useState('all');
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeRequest, setActiveRequest] = useState(null);

  const loadNearby = useCallback(async (r) => {
    setLoading(true);
    setError('');
    try {
      // GET /requests/nearby returns raw NearbyRequest[] directly
      const data = await api.getNearbyRequests({ radius: Number(r) });
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Could not load nearby requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNearby(radius);
  }, [radius, loadNearby]);

  const handleRespondSuccess = async (requestId) => {
    setRequests((prev) =>
      prev.map((item) =>
        item._id === requestId ? { ...item, alreadyResponded: true } : item
      )
    );
    toast.success('Response sent! The requester can now see your offer and contact details.');
  };

  const areas = useMemo(() => {
    const set = new Set();
    requests.forEach((r) => {
      if (r.requester?.area) set.add(r.requester.area);
    });
    return Array.from(set).sort();
  }, [requests]);

  const visibleRequests = useMemo(() => {
    if (areaFilter === 'all') return requests;
    return requests.filter(
      (r) => String(r.requester?.area || '').toLowerCase() === areaFilter.toLowerCase()
    );
  }, [requests, areaFilter]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Nearby Urgent Requests
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Open requests across Nagpur, sorted critical-first. Tap &ldquo;I have it&rdquo; to respond.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {areas.length > 0 && (
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              aria-label="Filter by Nagpur area"
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-800 shadow-xs focus:border-orange-500 focus:outline-none"
            >
              <option value="all">All areas ({requests.length})</option>
              {areas.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          )}
          <select
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            aria-label="Nearby radius"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 shadow-xs focus:border-orange-500 focus:outline-none"
          >
            {RADIUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Within: {opt.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadNearby(radius)}
            disabled={loading}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">Could not load nearby requests</p>
            <p className="mt-0.5">{error}</p>
            <button
              type="button"
              onClick={() => loadNearby(radius)}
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

      {!loading && !error && visibleRequests.length === 0 && (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Radar className="mx-auto h-11 w-11 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">
            No open urgent requests nearby
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {areaFilter !== 'all'
              ? `No open requests in ${areaFilter}. Try switching to all areas.`
              : `All clear within ${radius === '0' ? 'all of Nagpur' : `${radius} km`}. Check back soon or expand your radius.`}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {areaFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setAreaFilter('all')}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Show All Areas
              </button>
            )}
            {radius !== '0' && (
              <button
                type="button"
                onClick={() => setRadius('0')}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Show Requests Across All Nagpur
              </button>
            )}
          </div>
        </div>
      )}

      {!loading && !error && visibleRequests.length > 0 && (
        <div className="mt-5 space-y-4">
          {visibleRequests.map((req) => {
            const requester = req.requester || {};
            const waMsg = `Hi ${requester.businessName || ''}, I saw your urgent PartFinder request for "${req.partName}"${
              req.partNumber ? ` (${req.partNumber})` : ''
            }. I may be able to help!`;
            return (
              <article
                key={req._id}
                className={`rounded-2xl border bg-white p-4 shadow-xs transition sm:p-5 ${
                  req.urgency === 'critical'
                    ? 'border-red-200 ring-1 ring-red-100'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <UrgencyBadge urgency={req.urgency} />
                    <DistanceBadge distanceKm={req.distanceKm} />
                    {req.alreadyResponded && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Already responded
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-400">
                    {formatRelativeTime(req.createdAt)}
                  </span>
                </div>

                <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/requests/${req._id}`}
                      className="text-lg font-extrabold text-slate-900 hover:text-orange-700"
                    >
                      {req.partName}
                    </Link>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      {req.partNumber && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-medium text-slate-700">
                          #{req.partNumber}
                        </span>
                      )}
                      <span>
                        Qty needed: <strong className="font-mono text-slate-900">{req.quantity}</strong>
                      </span>
                      {req.neededBy && (
                        <span className="inline-flex items-center gap-1 font-medium text-amber-700">
                          <Clock className="h-3 w-3" />
                          By {formatDateTime(req.neededBy)}
                        </span>
                      )}
                    </div>

                    {req.note && (
                      <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                        &ldquo;{req.note}&rdquo;
                      </p>
                    )}

                    {/* Requester info */}
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        {requester.businessName || 'Requester'}
                      </span>
                      {requester.role && <RoleBadge role={requester.role} />}
                      {requester.area && (
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {requester.area}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 md:items-end md:border-t-0 md:pt-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {req.alreadyResponded ? (
                        <Link
                          to={`/requests/${req._id}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          View Your Offer
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveRequest(req)}
                          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.98]"
                        >
                          <Hand className="h-4 w-4" />
                          I have it
                        </button>
                      )}
                      <Link
                        to={`/requests/${req._id}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Details
                      </Link>
                    </div>
                    <ContactButtons phone={requester.phone} message={waMsg} compact />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <RespondModal
        open={Boolean(activeRequest)}
        requestItem={activeRequest}
        onClose={() => setActiveRequest(null)}
        onSubmitted={handleRespondSuccess}
      />
    </div>
  );
}
