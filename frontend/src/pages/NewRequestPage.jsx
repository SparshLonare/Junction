import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Zap,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
  PlusCircle,
  Lock,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { VALID_URGENCIES } from '../utils/format';
import { PartCard } from '../components/PartCard';
import { AnonymousBadge, UrgencyBadge } from '../components/Badges';

const URGENCY_OPTIONS = [
  { value: 'critical', label: 'Critical', desc: 'Line stopped / immediate', activeClass: 'border-red-500 bg-red-50 text-red-800 ring-2 ring-red-500/20' },
  { value: 'high', label: 'High', desc: 'Needed today', activeClass: 'border-orange-500 bg-orange-50 text-orange-800 ring-2 ring-orange-500/20' },
  { value: 'medium', label: 'Medium', desc: 'Within 2–3 days', activeClass: 'border-amber-500 bg-amber-50 text-amber-800 ring-2 ring-amber-500/20' },
  { value: 'low', label: 'Low', desc: 'Planned / backup', activeClass: 'border-sky-500 bg-sky-50 text-sky-800 ring-2 ring-sky-500/20' },
];

export function NewRequestPage() {
  const { user } = useAuth();
  const [form, setForm] = useState({
    partName: '',
    partNumber: '',
    quantity: '1',
    urgency: 'high',
    neededBy: '',
    note: '',
    blind: true,
    watch: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdResult, setCreatedResult] = useState(null);

  const setField = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const partName = form.partName.trim();
    if (!partName) {
      setError('Part name is required.');
      return;
    }

    const qtyNum = form.quantity.trim() === '' ? 1 : Number(form.quantity);
    if (!Number.isFinite(qtyNum) || qtyNum < 1) {
      setError('Quantity must be at least 1.');
      return;
    }

    if (!VALID_URGENCIES.includes(form.urgency)) {
      setError('Please select a valid urgency level.');
      return;
    }

    let neededByIso = null;
    if (form.neededBy) {
      const parsed = new Date(form.neededBy);
      if (Number.isNaN(parsed.getTime())) {
        setError('Please enter a valid needed-by date/time.');
        return;
      }
      neededByIso = parsed.toISOString();
    }

    const payload = {
      partName,
      partNumber: form.partNumber.trim(),
      quantity: Math.floor(qtyNum),
      urgency: form.urgency,
      neededBy: neededByIso,
      note: form.note.trim(),
      blind: Boolean(form.blind),
      watch: Boolean(form.watch),
    };

    setSubmitting(true);
    setError('');
    try {
      const res = await api.createRequest(payload);
      const isAnonymous = Boolean(res.anonymous || res.request?.blind);
      setCreatedResult({
        request: res.request,
        matches: Array.isArray(res.matches) ? res.matches : [],
        anonymous: isAnonymous,
      });
      if (isAnonymous) {
        toast.success('Anonymous request routed privately.');
      } else {
        toast.success(
          res.matches?.length
            ? `Request posted! Found ${res.matches.length} instant nearby match${res.matches.length === 1 ? '' : 'es'}.`
            : 'Urgent request posted! Nearby suppliers can now respond.'
        );
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setError(err.message || 'Could not post urgent request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handlePostAnother = () => {
    setCreatedResult(null);
    setForm({
      partName: '',
      partNumber: '',
      quantity: '1',
      urgency: 'high',
      neededBy: '',
      note: '',
      blind: true,
      watch: true,
    });
    setError('');
  };

  // Post-submit Instant Matches View
  if (createdResult) {
    const { request, matches, anonymous } = createdResult;
    return (
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                {anonymous ? <Lock className="h-5 w-5" /> : <CheckCircle2 className="h-5 w-5" />}
              </span>
              <div>
                <h1 className="text-xl font-extrabold text-emerald-950">
                  {anonymous ? 'Anonymous Request Routed' : 'Urgent Request Posted!'}
                </h1>
                {anonymous && (
                  <p className="mt-1 text-sm font-medium text-emerald-900">
                    Your anonymous request was routed. You will see offers here if a holder chooses to respond.
                  </p>
                )}
                <p className="mt-1 text-sm text-emerald-900">
                  <strong>{request.partName}</strong>
                  {request.partNumber && (
                    <span className="ml-1.5 font-mono text-xs text-emerald-800">
                      #{request.partNumber}
                    </span>
                  )}{' '}
                  · Qty <strong>{request.quantity}</strong>
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {anonymous && <AnonymousBadge />}
                  <UrgencyBadge urgency={request.urgency} />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {anonymous ? (
                <Link
                  to={`/requests/${request._id}/offers`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
                >
                  View Anonymous Offers
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  to={`/requests/${request._id}`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800"
                >
                  Track Responses
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <button
                type="button"
                onClick={handlePostAnother}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-100/60"
              >
                <PlusCircle className="h-4 w-4" />
                Post Another
              </button>
            </div>
          </div>
        </div>

        {/* Public Instant Matches Section (blind stock is never shown here) */}
        <section className="mt-6">
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-orange-600">
              <Zap className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                {anonymous
                  ? `Public Dealer Listings (${matches.length})`
                  : `Instant Nearby Matches (${matches.length})`}
              </h2>
              <p className="text-xs text-slate-500">
                {anonymous
                  ? 'Optional public listings from open dealers within 50 km. Private Blind Match offers will appear on your Anonymous Offers page.'
                  : 'Up to 5 in-stock parts within 50 km matching your request (excluding your own stock). Call or WhatsApp immediately!'}
              </p>
            </div>
          </div>

          {matches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
              <p className="text-base font-bold text-slate-800">
                {anonymous
                  ? 'No public dealer listings within 50 km'
                  : 'No instant stock matches within 50 km yet'}
              </p>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                {anonymous
                  ? 'Check your Anonymous Offers page to see if any private holder chooses to respond.'
                  : 'Your request is live in the nearby urgent queue so suppliers and neighbouring factories can tap “I have it”.'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-3">
                <Link
                  to={`/search?q=${encodeURIComponent(request.partName)}&radius=0`}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Search Anywhere
                </Link>
                <Link
                  to={anonymous ? `/requests/${request._id}/offers` : '/requests/mine'}
                  className="rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white hover:bg-orange-700"
                >
                  {anonymous ? 'Open Anonymous Offers' : 'Go to My Requests'}
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {matches.map((part) => (
                <PartCard
                  key={part._id}
                  part={part}
                  currentUserId={user?._id}
                  contextNote={`Hi ${part.supplier?.businessName || ''}, urgent requirement for ${request.partName}${
                    request.partNumber ? ` (${request.partNumber})` : ''
                  }, qty ${request.quantity}. Saw your listing on PartFinder—can we pick it up?`}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-5">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700">
          <AlertTriangle className="h-3.5 w-3.5" />
          Urgent Broadcast + Instant Match
        </div>
        <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900">
          Post an Urgent Part Request
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          We&apos;ll instantly check nearby stock within 50 km and alert suppliers in your area.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
        noValidate
      >
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="req-part-name" className="block text-xs font-semibold text-slate-700">
            Part Name <span className="text-red-500">*</span>
          </label>
          <input
            id="req-part-name"
            type="text"
            required
            value={form.partName}
            onChange={setField('partName')}
            placeholder="e.g., Proximity Sensor M18"
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            autoFocus
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="req-part-no" className="block text-xs font-semibold text-slate-700">
              Part Number / Model <span className="text-slate-400">(optional)</span>
            </label>
            <input
              id="req-part-no"
              type="text"
              value={form.partNumber}
              onChange={setField('partNumber')}
              placeholder="e.g., PRX-M18"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <div>
            <label htmlFor="req-qty" className="block text-xs font-semibold text-slate-700">
              Quantity Needed <span className="text-red-500">*</span>
            </label>
            <input
              id="req-qty"
              type="number"
              min="1"
              step="1"
              required
              value={form.quantity}
              onChange={setField('quantity')}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>
        </div>

        {/* Visual Urgency Selector */}
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-700">
            Urgency Level <span className="text-red-500">*</span>
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {URGENCY_OPTIONS.map((opt) => {
              const active = form.urgency === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, urgency: opt.value }))}
                  className={`rounded-xl border p-3 text-left transition ${
                    active
                      ? opt.activeClass
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-xs font-bold">{opt.label}</p>
                  <p className="mt-0.5 text-[11px] opacity-80">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="req-needed-by" className="block text-xs font-semibold text-slate-700">
            Needed By <span className="text-slate-400">(optional date &amp; time)</span>
          </label>
          <input
            id="req-needed-by"
            type="datetime-local"
            value={form.neededBy}
            onChange={setField('neededBy')}
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          />
        </div>

        <div>
          <label htmlFor="req-note" className="block text-xs font-semibold text-slate-700">
            Notes for Suppliers <span className="text-slate-400">(optional)</span>
          </label>
          <textarea
            id="req-note"
            rows={3}
            value={form.note}
            onChange={setField('note')}
            placeholder="e.g., Conveyor line stopped, need today. PNP NO 3-wire acceptable."
            className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          />
          {form.blind && (
            <p className="mt-1.5 text-[11px] font-medium text-amber-800">
              Warning: Do not put your company name, phone number, or address in the note.
            </p>
          )}
        </div>

        {/* Anonymous (Blind Match) Toggle */}
        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3.5 transition hover:border-slate-300">
          <div className="min-w-0">
            <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <Lock className="h-4 w-4 text-orange-600" />
              Anonymous request (Blind Match)
            </span>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              Keeps your identity hidden and privately routes to matching blind-stock holders via neutral broker hubs. Max 6 anonymous requests per hour.
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.blind}
            onChange={(e) => setForm((prev) => ({ ...prev, blind: e.target.checked }))}
            className="mt-1 h-4.5 w-4.5 shrink-0 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
          />
        </label>

        {/* Watch Mode Toggle */}
        <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 transition hover:border-slate-300">
          <div className="min-w-0">
            <span className="text-sm font-semibold text-slate-900">
              Notify me when a matching part gets listed
            </span>
            <p className="mt-0.5 text-xs text-slate-500">
              Watch mode alerts you for 7 days if matching public stock is newly added or restocked within 50 km.
            </p>
          </div>
          <input
            type="checkbox"
            checked={form.watch}
            onChange={(e) => setForm((prev) => ({ ...prev, watch: e.target.checked }))}
            className="mt-1 h-4.5 w-4.5 shrink-0 rounded border-slate-300 text-orange-600 focus:ring-orange-500"
          />
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-700 active:scale-[0.99] disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              {form.blind ? 'Routing Anonymous Request...' : 'Posting & Finding Instant Matches...'}
            </>
          ) : form.blind ? (
            <>
              <Lock className="h-4 w-4" />
              Post Anonymous Request
            </>
          ) : (
            <>
              <Zap className="h-4 w-4" />
              Post Request &amp; Check Instant Matches
            </>
          )}
        </button>
      </form>
    </div>
  );
}
