import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  Zap,
  MapPin,
  PhoneCall,
  Package,
  Radar,
  PlusCircle,
  ClipboardList,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StatsStrip } from '../components/StatsStrip';

const QUICK_SEARCH_CHIPS = [
  'beairng 6204',
  'M18 prox sensor',
  'Vbelt B 52',
  'solenoid valve',
  'oil seal',
];

export function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-slate-900 text-white">
        <div className="industrial-grid-dark absolute inset-0" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-orange-600/20 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 left-1/4 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-300">
              <Zap className="h-3.5 w-3.5 text-orange-400" />
              Hingna MIDC · Butibori MIDC · MIHAN
            </div>

            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
              Stop waiting days when a machine goes down.{' '}
              <span className="text-orange-500">Find the spare part nearby.</span>
            </h1>

            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              PartFinder connects Nagpur factories with local dealers, repair shops, and neighbouring surplus stock—so you can search real inventory, broadcast urgent requests, and call or WhatsApp in one tap.
            </p>

            {/* Embedded Quick Fuzzy Search Bar */}
            <form onSubmit={handleQuickSearch} className="mt-7 max-w-2xl">
              <div className="flex flex-col gap-2 rounded-2xl border border-slate-700 bg-slate-800/90 p-2 shadow-xl sm:flex-row sm:items-center">
                <div className="flex flex-1 items-center gap-2.5 px-2.5">
                  <Search className="h-5 w-5 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Try fuzzy search: beairng 6204, M18 prox, Vbelt..."
                    className="w-full bg-transparent py-2 text-sm text-white placeholder-slate-400 focus:outline-none sm:text-base"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-500 active:scale-[0.98]"
                >
                  Search Stock
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium text-slate-400">Popular searches:</span>
                {QUICK_SEARCH_CHIPS.map((term) => (
                  <Link
                    key={term}
                    to={`/search?q=${encodeURIComponent(term)}`}
                    className="rounded-full border border-slate-700 bg-slate-800/70 px-2.5 py-1 text-xs font-medium text-slate-200 transition hover:border-orange-500/50 hover:text-orange-300"
                  >
                    {term}
                  </Link>
                ))}
              </div>
            </form>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {!isAuthenticated ? (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-slate-100"
                  >
                    Register Your Business
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800/80 px-5 py-3 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-slate-800"
                  >
                    Log in (Demo Accounts Inside)
                  </Link>
                </>
              ) : user?.role === 'supplier' ? (
                <>
                  <Link
                    to="/requests/nearby"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-slate-100"
                  >
                    <Radar className="h-4 w-4 text-orange-600" />
                    View Nearby Urgent Requests
                  </Link>
                  <Link
                    to="/inventory"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800/80 px-5 py-3 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-slate-800"
                  >
                    <Package className="h-4 w-4" />
                    Manage My Stock
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    to="/requests/new"
                    className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-orange-500"
                  >
                    <PlusCircle className="h-4 w-4" />
                    Post Urgent Request
                  </Link>
                  <Link
                    to="/requests/mine"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800/80 px-5 py-3 text-sm font-semibold text-white transition hover:border-slate-500 hover:bg-slate-800"
                  >
                    <ClipboardList className="h-4 w-4" />
                    View My Requests
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Live /api/stats Impact Cards */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
              Live Network Activity
            </h2>
            <p className="text-xs text-slate-500 sm:text-sm">
              Real-time metrics from the PartFinder Nagpur MIDC network.
            </p>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700 sm:text-sm"
          >
            Browse all parts
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <StatsStrip />
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-4 pb-12 pt-2 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
              <Search className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">Typo-Tolerant Fuzzy Search</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Search real shop-floor shorthand like <code className="rounded bg-slate-100 px-1 font-mono text-xs">6204 brg</code> or <code className="rounded bg-slate-100 px-1 font-mono text-xs">Vbelt B 52</code>. Ranked by match relevance and distance from your plant.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
              <MapPin className="h-5 w-5 text-orange-400" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">Instant Match Broadcast</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Post a critical breakdown request and immediately see up to 5 nearby in-stock matches while alerting dealers across Hingna, Butibori, and MIHAN.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
              <PhoneCall className="h-5 w-5" />
            </span>
            <h3 className="mt-4 text-base font-bold text-slate-900">One-Tap Call &amp; WhatsApp</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Zero platform friction when a line is stopped. Call the counter directly or send a pre-filled WhatsApp message to arrange pickup immediately.
            </p>
          </div>
        </div>

        {/* Belt coverage & role strip */}
        <div className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs md:grid-cols-2 md:items-center md:p-6">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              Factories &amp; Suppliers both win
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              Both roles can search parts, manage surplus stock, post urgent requests, and respond with availability.
            </p>
            <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Bulk Excel / CSV upload
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-4 w-4 text-orange-600" />
                Critical-first alert queue
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 md:justify-end">
            <Link
              to="/register?role=factory"
              className="rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-900 transition hover:border-slate-400 hover:bg-slate-100"
            >
              Join as Factory
            </Link>
            <Link
              to="/register?role=supplier"
              className="rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-orange-700"
            >
              Join as Supplier / Dealer
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
