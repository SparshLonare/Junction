import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  SlidersHorizontal,
  LocateFixed,
  Loader2,
  AlertCircle,
  PackageSearch,
  X,
  PlusCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { PartCard } from '../components/PartCard';
import { NagpurAreaPicker } from '../components/NagpurAreaPicker';
import { NAGPUR_AREAS_BY_ZONE } from '../data/nagpurAreas';

const RADIUS_OPTIONS = [
  { value: '5', label: '5 km' },
  { value: '10', label: '10 km' },
  { value: '25', label: '25 km' },
  { value: '50', label: '50 km' },
  { value: '100', label: '100 km' },
  { value: '0', label: 'All Nagpur / Anywhere' },
];

export function SearchPage() {
  const { user, isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQ = searchParams.get('q') || '';
  const initialRadius = searchParams.get('radius') ?? '50';
  const initialArea = searchParams.get('area') || '';

  const [query, setQuery] = useState(initialQ);
  const [radius, setRadius] = useState(initialRadius);
  const [areaFilter, setAreaFilter] = useState(initialArea);
  const [overrideLat, setOverrideLat] = useState('');
  const [overrideLng, setOverrideLng] = useState('');
  const [overrideLabel, setOverrideLabel] = useState('');
  const [showFilters, setShowFilters] = useState(Boolean(initialArea));

  // Client-side filters (backend has no category/condition query params)
  const [conditionFilter, setConditionFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [locating, setLocating] = useState(false);
  const [lastSearchedQ, setLastSearchedQ] = useState(initialQ);

  const abortRef = useRef(null);

  const runSearch = useCallback(async ({ q, r, lat, lng, area }) => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');
    try {
      const data = await api.search({
        q: q?.trim() || undefined,
        radius: r !== '' ? Number(r) : 50,
        lat: lat?.trim() && lng?.trim() ? lat.trim() : undefined,
        lng: lat?.trim() && lng?.trim() ? lng.trim() : undefined,
        area: area?.trim() || undefined,
        signal: controller.signal,
      });
      const list = Array.isArray(data?.results) ? data.results : [];
      setResults(list);
      setLastSearchedQ(q?.trim() || '');
    } catch (err) {
      if (err.name === 'AbortError') return;
      setError(err.message || 'Search failed. Please try again.');
      setResults([]);
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
      }
    }
  }, []);

  // Sync and run search when URL query changes
  useEffect(() => {
    const urlQ = searchParams.get('q') || '';
    const urlR = searchParams.get('radius') ?? '50';
    const urlArea = searchParams.get('area') || '';
    setQuery(urlQ);
    setRadius(urlR);
    setAreaFilter(urlArea);
    if (urlArea) setShowFilters(true);
    runSearch({ q: urlQ, r: urlR, lat: overrideLat, lng: overrideLng, area: urlArea });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const updateUrl = (qVal, rVal, areaVal) => {
    const next = new URLSearchParams();
    if (qVal.trim()) next.set('q', qVal.trim());
    if (rVal !== '50') next.set('radius', rVal);
    if (areaVal.trim()) next.set('area', areaVal.trim());
    const sameParams = next.toString() === searchParams.toString();
    setSearchParams(next);
    if (sameParams) {
      runSearch({ q: qVal, r: rVal, lat: overrideLat, lng: overrideLng, area: areaVal });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    updateUrl(query, radius, areaFilter);
  };

  const handleRadiusChange = (val) => {
    setRadius(val);
    updateUrl(query, val, areaFilter);
  };

  const handleAreaFilterChange = (val) => {
    setAreaFilter(val);
    updateUrl(query, radius, val);
  };

  const handlePresetLocation = (preset) => {
    setOverrideLat(preset.lat);
    setOverrideLng(preset.lng);
    setOverrideLabel(preset.label);
    toast.success(`Measuring distance from ${preset.label}`);
    runSearch({ q: query, r: radius, lat: preset.lat, lng: preset.lng, area: areaFilter });
  };

  const handleClearOverride = () => {
    setOverrideLat('');
    setOverrideLng('');
    setOverrideLabel('');
    runSearch({ q: query, r: radius, lat: '', lng: '', area: areaFilter });
  };

  const handleUseGPS = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        setOverrideLat(lat);
        setOverrideLng(lng);
        setOverrideLabel('Current GPS');
        setLocating(false);
        toast.success('Using your current GPS coordinates');
        runSearch({ q: query, r: radius, lat, lng, area: areaFilter });
      },
      (geoErr) => {
        setLocating(false);
        toast.error(geoErr.message || 'Unable to get current location.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Available categories extracted dynamically from returned results
  const categories = useMemo(() => {
    const set = new Set();
    results.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set).sort();
  }, [results]);

  const filteredResults = useMemo(() => {
    return results.filter((p) => {
      if (conditionFilter !== 'all' && p.condition !== conditionFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      return true;
    });
  }, [results, conditionFilter, categoryFilter]);

  const hasCoordOverride = overrideLat.trim() !== '' && overrideLng.trim() !== '';
  const hasSavedCoords = Boolean(user?.location?.lat != null && user?.location?.lng != null);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header & Search Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl">
              Search Spare Stock Across Nagpur
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Covers all Nagpur areas &amp; industrial belts. Fuzzy search tolerates typos &amp; shorthand (e.g., <code className="font-mono text-slate-700">6204 bearing</code>).
            </p>
          </div>
          <Link
            to="/requests/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-orange-700 sm:text-sm"
          >
            <PlusCircle className="h-4 w-4" />
            Can&apos;t find it? Post Urgent
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search part name or number (leave blank to browse all nearby stock)"
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-9 text-sm text-slate-900 shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  updateUrl('', radius, areaFilter);
                }}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Clear search query"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            value={radius}
            onChange={(e) => handleRadiusChange(e.target.value)}
            aria-label="Search radius"
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-800 shadow-xs focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          >
            {RADIUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Radius: {opt.label}
              </option>
            ))}
          </select>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            Search
          </button>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
              showFilters || hasCoordOverride || areaFilter || conditionFilter !== 'all' || categoryFilter !== 'all'
                ? 'border-orange-300 bg-orange-50 text-orange-700'
                : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Filters
          </button>
        </form>

        {/* Active origin status bar */}
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-orange-600" />
            {hasCoordOverride ? (
              <span>
                Origin: <strong className="text-slate-800">{overrideLabel || 'Custom override'}</strong>{' '}
                <span className="font-mono text-slate-400">
                  ({overrideLat}, {overrideLng})
                </span>
              </span>
            ) : isAuthenticated && hasSavedCoords ? (
              <span>
                Origin: <strong>{user.area || 'Your saved location'}</strong>{' '}
                <span className="font-mono text-slate-400">
                  ({user.location.lat.toFixed(3)}, {user.location.lng.toFixed(3)})
                </span>
              </span>
            ) : (
              <span>
                No origin location set — distance badges show <code className="font-mono">n/a</code> unless you pick any Nagpur locality in Filters.
              </span>
            )}
          </span>
          {areaFilter && (
            <button
              type="button"
              onClick={() => handleAreaFilterChange('')}
              className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 font-semibold text-orange-700 hover:bg-orange-100"
            >
              Area: {areaFilter}
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        {/* Collapsible Filters & GPS Override */}
        {showFilters && (
          <div className="mt-4 grid gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 md:grid-cols-2">
            {/* Client-side Condition & Category */}
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Filter Returned Results
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="filter-area" className="block text-[11px] font-semibold text-slate-600">
                    Nagpur Area
                  </label>
                  <select
                    id="filter-area"
                    value={areaFilter}
                    onChange={(e) => handleAreaFilterChange(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
                  >
                    <option value="">All Nagpur areas</option>
                    {NAGPUR_AREAS_BY_ZONE.map((zone) => (
                      <optgroup key={zone.id} label={zone.label}>
                        {zone.areas.map((a) => (
                          <option key={a.id} value={a.label}>
                            {a.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-condition" className="block text-[11px] font-semibold text-slate-600">
                    Condition
                  </label>
                  <select
                    id="filter-condition"
                    value={conditionFilter}
                    onChange={(e) => setConditionFilter(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
                  >
                    <option value="all">All conditions</option>
                    <option value="new">New</option>
                    <option value="refurbished">Refurbished</option>
                    <option value="used">Used</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="filter-category" className="block text-[11px] font-semibold text-slate-600">
                    Category
                  </label>
                  <select
                    id="filter-category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-800"
                  >
                    <option value="all">All categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {(areaFilter || conditionFilter !== 'all' || categoryFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setConditionFilter('all');
                    setCategoryFilter('all');
                    if (areaFilter) handleAreaFilterChange('');
                  }}
                  className="text-xs font-semibold text-orange-600 hover:underline"
                >
                  Reset area/category/condition filters
                </button>
              )}
            </div>

            {/* Optional GPS / Nagpur Area Distance Override */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Distance From (Nagpur Location)
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleUseGPS}
                    disabled={locating}
                    className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-orange-400 hover:text-orange-700"
                  >
                    {locating ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <LocateFixed className="h-3 w-3 text-orange-600" />
                    )}
                    Use GPS
                  </button>
                  {hasCoordOverride && (
                    <button
                      type="button"
                      onClick={handleClearOverride}
                      className="rounded-md px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-200 hover:text-slate-800"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
              <NagpurAreaPicker
                selectedLat={overrideLat}
                selectedLng={overrideLng}
                selectedLabel={overrideLabel}
                onSelect={handlePresetLocation}
                selectLabel="Measure distance from any Nagpur area"
                compact
              />
            </div>
          </div>
        )}
      </div>

      {/* Results Header */}
      <div className="mb-4 mt-6 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-slate-700">
          {loading ? (
            'Searching local stock...'
          ) : (
            <>
              Showing <span className="font-extrabold text-slate-900 tabular-nums">{filteredResults.length}</span>
              {filteredResults.length !== results.length && ` of ${results.length}`} in-stock part
              {filteredResults.length === 1 ? '' : 's'}
              {lastSearchedQ && (
                <>
                  {' '}for <span className="text-orange-700">&ldquo;{lastSearchedQ}&rdquo;</span>
                </>
              )}
              {areaFilter && (
                <>
                  {' '}in <span className="text-slate-900">{areaFilter}</span>
                </>
              )}
              {radius === '0' ? ' (All Nagpur / Anywhere)' : ` within ${radius} km`}
            </>
          )}
        </p>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-5 text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-bold">Could not load search results</p>
            <p className="mt-0.5 text-sm">{error}</p>
            <button
              type="button"
              onClick={() => runSearch({ q: query, r: radius, lat: overrideLat, lng: overrideLng, area: areaFilter })}
              className="mt-3 rounded-lg bg-red-700 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-800"
            >
              Retry Search
            </button>
          </div>
        </div>
      )}

      {/* Loading Skeleton */}
      {loading && !error && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex justify-between">
                <div className="h-5 w-16 rounded bg-slate-200" />
                <div className="h-5 w-14 rounded bg-slate-200" />
              </div>
              <div className="mt-4 h-5 w-3/4 rounded bg-slate-200" />
              <div className="mt-2 h-4 w-1/3 rounded bg-slate-100" />
              <div className="mt-8 flex justify-between border-t border-slate-100 pt-4">
                <div className="h-7 w-20 rounded bg-slate-200" />
                <div className="h-6 w-14 rounded bg-slate-200" />
              </div>
              <div className="mt-6 flex gap-2">
                <div className="h-9 w-20 rounded-lg bg-slate-200" />
                <div className="h-9 w-28 rounded-lg bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && filteredResults.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <PackageSearch className="mx-auto h-11 w-11 text-slate-400" />
          <h2 className="mt-3 text-lg font-bold text-slate-900">No matching parts found</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
            {results.length > 0
              ? 'Your category or condition filter hid the returned items. Try clearing those filters.'
              : areaFilter
                ? `No stocked parts matched in "${areaFilter}". Try clearing the area filter or searching all of Nagpur.`
                : 'Try expanding the radius to "All Nagpur / Anywhere", checking the part number, or posting an urgent request so nearby suppliers respond directly.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            {areaFilter && results.length === 0 && (
              <button
                type="button"
                onClick={() => handleAreaFilterChange('')}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Search All Nagpur Areas
              </button>
            )}
            {radius !== '0' && results.length === 0 && (
              <button
                type="button"
                onClick={() => handleRadiusChange('0')}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Search Anywhere
              </button>
            )}
            <Link
              to="/requests/new"
              className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white shadow-xs hover:bg-orange-700"
            >
              <PlusCircle className="h-4 w-4" />
              Post Urgent Request
            </Link>
          </div>
        </div>
      )}

      {/* Results Grid */}
      {!loading && !error && filteredResults.length > 0 && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredResults.map((part) => (
            <PartCard key={part._id} part={part} currentUserId={user?._id} />
          ))}
        </div>
      )}
    </div>
  );
}
