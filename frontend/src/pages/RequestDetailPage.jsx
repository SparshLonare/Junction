import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  MapPin,
  Clock,
  CalendarCheck,
  Hand,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Package,
  RefreshCw,
  XCircle,
  RotateCcw,
  Handshake,
  Lock,
  ArrowRight,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { formatDateTime, formatINR, formatRelativeTime } from '../utils/format';
import { AnonymousBadge, ConditionBadge, RoleBadge, StatusBadge, UrgencyBadge } from '../components/Badges';
import { ContactButtons } from '../components/ContactButtons';
import { RespondModal } from '../components/RespondModal';

function getStatusActions(currentStatus) {
  switch (currentStatus) {
    case 'open':
      return [
        { status: 'matched', label: 'Mark Matched', icon: Handshake, style: 'border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-100' },
        { status: 'fulfilled', label: 'Mark Fulfilled', icon: CheckCircle2, style: 'bg-emerald-600 text-white hover:bg-emerald-700' },
        { status: 'cancelled', label: 'Cancel Request', icon: XCircle, style: 'border-slate-300 bg-white text-slate-700 hover:bg-red-50 hover:border-red-200 hover:text-red-700' },
      ];
    case 'matched':
      return [
        { status: 'fulfilled', label: 'Mark Fulfilled', icon: CheckCircle2, style: 'bg-emerald-600 text-white hover:bg-emerald-700' },
        { status: 'open', label: 'Reopen', icon: RotateCcw, style: 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50' },
        { status: 'cancelled', label: 'Cancel', icon: XCircle, style: 'border-slate-300 bg-white text-slate-700 hover:bg-red-50 hover:border-red-200 hover:text-red-700' },
      ];
    case 'fulfilled':
    case 'cancelled':
    default:
      return [
        { status: 'open', label: 'Reopen Request', icon: RotateCcw, style: 'border-slate-300 bg-white text-slate-800 hover:bg-slate-50' },
      ];
  }
}

export function RequestDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();

  const [request, setRequest] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState('');
  const [respondOpen, setRespondOpen] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getRequestById(id);
      setRequest(data?.request || null);
      setResponses(Array.isArray(data?.responses) ? data.responses : []);
    } catch (err) {
      setError(err.message || 'Could not load this request.');
      setRequest(null);
      setResponses([]);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const isRequester = Boolean(
    user?._id && request?.requester?._id && String(user._id) === String(request.requester._id)
  );
  const canRespond = Boolean(
    !isRequester &&
      request &&
      ['open', 'matched'].includes(request.status) &&
      responses.length === 0
  );

  const handleStatusChange = async (newStatus) => {
    setUpdatingStatus(newStatus);
    try {
      await api.updateRequestStatus(id, newStatus);
      // Refetch so populated request.requester stays intact (PATCH returns unpopulated ObjectId)
      await loadDetail();
      toast.success(`Request marked as ${newStatus}`);
    } catch (err) {
      toast.error(err.message || 'Failed to update status.');
    } finally {
      setUpdatingStatus('');
    }
  };

  const handleRespondSubmitted = async () => {
    // Refetch so populated supplier & part are shown cleanly
    await loadDetail();
    toast.success('Your response has been sent!');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16">
          <Loader2 className="h-8 w-8 animate-spin text-orange-600" />
          <p className="text-sm font-medium text-slate-600">Loading request details...</p>
        </div>
      </div>
    );
  }

  if (error || !request) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-red-800">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
            <div>
              <h1 className="text-lg font-extrabold">Unable to open request</h1>
              <p className="mt-1 text-sm">{error || 'Request not found.'}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link
                  to={user?.role === 'supplier' ? '/requests/nearby' : '/requests/mine'}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Requests
                </Link>
                <button
                  type="button"
                  onClick={loadDetail}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-100"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Retry
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const requester = request.requester || {};
  const backPath = isRequester ? '/requests/mine' : '/requests/nearby';
  const backLabel = isRequester ? 'Back to My Requests' : 'Back to Nearby Requests';
  const statusActions = getStatusActions(request.status);

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Top breadcrumb */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Link
          to={backPath}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>
        <button
          type="button"
          onClick={loadDetail}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Request Detail Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {request.blind && <AnonymousBadge />}
            <UrgencyBadge urgency={request.urgency} />
            <StatusBadge status={request.status} />
          </div>
          <span className="text-xs text-slate-500">
            Posted {formatRelativeTime(request.createdAt)} · {formatDateTime(request.createdAt)}
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {request.partName}
        </h1>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-700">
          {request.partNumber && (
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
              #{request.partNumber}
            </span>
          )}
          <span>
            Quantity needed: <strong className="font-mono text-slate-900">{request.quantity}</strong>
          </span>
          {request.neededBy && (
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-800">
              <Clock className="h-4 w-4 text-amber-600" />
              Needed by {formatDateTime(request.neededBy)}
            </span>
          )}
          {request.fulfilledAt && (
            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
              <CalendarCheck className="h-4 w-4" />
              Fulfilled {formatDateTime(request.fulfilledAt)}
            </span>
          )}
        </div>

        {request.note && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
            <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Request Note
            </p>
            <p>{request.note}</p>
          </div>
        )}

        {/* Requester Contact */}
        <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Requested by
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Building2 className="h-4 w-4 text-slate-400" />
                {requester.businessName || 'Requester'}
              </span>
              {requester.role && <RoleBadge role={requester.role} />}
              {requester.area && (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" />
                  {requester.area}
                </span>
              )}
            </div>
          </div>

          {!isRequester && (
            <ContactButtons
              phone={requester.phone}
              message={`Hi ${requester.businessName || ''}, regarding your PartFinder request for "${request.partName}".`}
              showNumber
            />
          )}
        </div>

        {/* Role-aware Action Bar */}
        {isRequester && (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
            <span className="mr-1 text-xs font-bold uppercase tracking-wider text-slate-500">
              Update Status:
            </span>
            {statusActions.map(({ status, label, icon: Icon, style }) => {
              const busy = updatingStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  disabled={Boolean(updatingStatus)}
                  onClick={() => handleStatusChange(status)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border border-transparent px-3.5 py-2 text-xs font-bold shadow-xs transition disabled:opacity-60 sm:text-sm ${style}`}
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Icon className="h-4 w-4" />}
                  {label}
                </button>
              );
            })}
          </div>
        )}

        {!isRequester && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            {canRespond ? (
              <>
                <p className="text-sm text-slate-600">
                  Have this part in stock? Send your price and pickup note.
                </p>
                <button
                  type="button"
                  onClick={() => setRespondOpen(true)}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-700"
                >
                  <Hand className="h-4 w-4" />
                  I have it
                </button>
              </>
            ) : responses.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                You have already responded to this request.
              </span>
            ) : (
              <span className="text-sm font-medium text-slate-500">
                This request is currently <strong>{request.status}</strong> and no longer accepts new responses.
              </span>
            )}
          </div>
        )}
      </section>

      {/* Anonymous Offers Link Section for Blind Requests */}
      {request.blind && isRequester && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-orange-400">
                <Lock className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Anonymous Offers (Blind Match)</h2>
                <p className="mt-0.5 text-sm text-slate-600">
                  Your anonymous request was routed privately. Open the offers page to review responses, pick a neutral hub, and view your pickup code.
                </p>
              </div>
            </div>
            <Link
              to={`/requests/${request._id}/offers`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-orange-700"
            >
              View Anonymous Offers
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* Responses Section (public requests) */}
      {!request.blind && (
      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900">
            {isRequester ? `Supplier Responses (${responses.length})` : 'Your Response'}
          </h2>
          {!isRequester && (
            <span className="text-xs text-slate-500">
              Only visible to you and the requester
            </span>
          )}
        </div>

        {responses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {isRequester ? 'No supplier responses yet' : 'You haven’t responded yet'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isRequester
                ? 'Nearby suppliers can see this request while it is open. Check back soon or try searching stock directly.'
                : 'Tap "I have it" above to share availability and your price.'}
            </p>
            {isRequester && (
              <Link
                to={`/search?q=${encodeURIComponent(request.partName)}`}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 hover:bg-slate-50"
              >
                Search Stock for &ldquo;{request.partName}&rdquo;
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {responses.map((resp) => {
              const supplier = resp.supplier || {};
              const part = resp.part;
              const priceLabel = formatINR(resp.price ?? part?.price);
              const waMsg = `Hi ${supplier.businessName || ''}, thanks for responding to my PartFinder request for "${request.partName}". Let's coordinate pickup!`;

              return (
                <article
                  key={resp._id}
                  className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-base font-bold text-slate-900">
                          <Building2 className="h-4 w-4 text-slate-400" />
                          {supplier.businessName || 'Supplier'}
                        </span>
                        {supplier.role && <RoleBadge role={supplier.role} />}
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        {supplier.area && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3 text-orange-600" />
                            {supplier.area}
                          </span>
                        )}
                        <span>Replied {formatRelativeTime(resp.createdAt)}</span>
                      </div>

                      {resp.note && (
                        <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-800">
                          {resp.note}
                        </p>
                      )}

                      {part && (
                        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-700">
                          <Package className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                          <span className="font-semibold text-slate-900">Linked part:</span>
                          <span>{part.name}</span>
                          {part.partNumber && (
                            <span className="font-mono text-slate-600">#{part.partNumber}</span>
                          )}
                          <ConditionBadge condition={part.condition} />
                          <span className="font-mono text-emerald-700">Qty {part.quantity}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-col gap-3 border-t border-slate-100 pt-3 sm:items-end sm:border-t-0 sm:pt-0">
                      <div className="sm:text-right">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Quoted price
                        </p>
                        <p
                          className={`mt-0.5 font-extrabold tabular-nums ${
                            priceLabel === 'Price on request'
                              ? 'text-sm text-slate-500'
                              : 'text-xl text-slate-900'
                          }`}
                        >
                          {priceLabel}
                        </p>
                      </div>

                      <ContactButtons phone={supplier.phone} message={waMsg} showNumber={isRequester} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
      )}

      <RespondModal
        open={respondOpen}
        requestItem={request}
        onClose={() => setRespondOpen(false)}
        onSubmitted={handleRespondSubmitted}
      />
    </div>
  );
}
