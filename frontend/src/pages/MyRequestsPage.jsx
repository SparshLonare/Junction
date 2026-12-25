import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  MessageSquare,
  ChevronRight,
  ClipboardList,
  Loader2,
  AlertCircle,
  RefreshCw,
  Clock,
  Lock,
  Eye,
} from 'lucide-react';
import { api } from '../api/client';
import { formatDateTime, formatRelativeTime } from '../utils/format';
import { AnonymousBadge, StatusBadge, UrgencyBadge } from '../components/Badges';

export function MyRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // GET /requests/mine returns raw RequestWithCount[] directly
      const data = await api.getMyRequests();
      setRequests(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Could not load your requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">My Requests</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track your urgent spare-part requests, supplier replies, and fulfillment status.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadRequests}
            disabled={loading}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <Link
            to="/requests/new"
            className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-orange-700"
          >
            <PlusCircle className="h-4 w-4" />
            Post Urgent Request
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-bold">Could not load requests</p>
            <p className="mt-0.5">{error}</p>
            <button
              type="button"
              onClick={loadRequests}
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

      {!loading && !error && requests.length === 0 && (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <ClipboardList className="mx-auto h-11 w-11 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">No requests posted yet</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            Need a bearing, sensor, or valve urgently? Post a request to get instant stock matches and direct supplier responses.
          </p>
          <Link
            to="/requests/new"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-orange-700"
          >
            <PlusCircle className="h-4 w-4" />
            Post Your First Urgent Request
          </Link>
        </div>
      )}

      {!loading && !error && requests.length > 0 && (
        <div className="mt-5 space-y-3">
          {requests.map((req) => {
            const isBlind = Boolean(req.blind);
            const targetPath = isBlind ? `/requests/${req._id}/offers` : `/requests/${req._id}`;
            const count = isBlind ? req.offerCount ?? 0 : req.responseCount ?? 0;
            const countLabel = isBlind
              ? `${count} ${count === 1 ? 'offer' : 'offers'}`
              : `${count} ${count === 1 ? 'response' : 'responses'}`;

            return (
              <div
                key={req._id}
                className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-orange-300 hover:shadow-sm sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {isBlind && <AnonymousBadge />}
                      <UrgencyBadge urgency={req.urgency} />
                      <StatusBadge status={req.status} />
                      {req.status === 'open' && req.watch !== false && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                          <Eye className="h-3 w-3" />
                          Watching
                        </span>
                      )}
                      <span className="text-xs text-slate-400">
                        Posted {formatRelativeTime(req.createdAt)}
                      </span>
                    </div>

                    <Link
                      to={targetPath}
                      className="mt-2.5 block text-lg font-bold text-slate-900 group-hover:text-orange-700"
                    >
                      {req.partName}
                    </Link>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                      {req.partNumber && (
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono font-medium text-slate-700">
                          #{req.partNumber}
                        </span>
                      )}
                      <span>
                        Qty: <strong className="font-mono text-slate-900">{req.quantity}</strong>
                      </span>
                      {req.neededBy && (
                        <span className="inline-flex items-center gap-1 text-amber-700">
                          <Clock className="h-3 w-3" />
                          Needed by {formatDateTime(req.neededBy)}
                        </span>
                      )}
                    </div>

                    {req.note && (
                      <p className="mt-2 line-clamp-2 text-sm text-slate-600">{req.note}</p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                        count > 0
                          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isBlind ? (
                        <Lock className="h-3.5 w-3.5" />
                      ) : (
                        <MessageSquare className="h-3.5 w-3.5" />
                      )}
                      {countLabel}
                    </span>

                    <div className="flex items-center gap-3">
                      {isBlind && (
                        <Link
                          to={`/requests/${req._id}`}
                          className="text-xs font-semibold text-slate-500 hover:text-slate-900"
                        >
                          Details
                        </Link>
                      )}
                      <Link
                        to={targetPath}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
                      >
                        {isBlind ? 'View Offers' : 'View details'}
                        <ChevronRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
