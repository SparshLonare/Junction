const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

/**
 * Format INR price. Returns "Price on request" for null/undefined/NaN/<=0.
 */
export function formatINR(price) {
  if (price === null || price === undefined || price === '') {
    return 'Price on request';
  }
  const num = Number(price);
  if (!Number.isFinite(num) || num <= 0) {
    return 'Price on request';
  }
  return Number.isInteger(num) ? inrFormatter.format(num) : inrDecimalFormatter.format(num);
}

/**
 * Format distance in kilometers. Returns null if unavailable.
 */
export function formatDistance(distanceKm) {
  if (distanceKm === null || distanceKm === undefined || !Number.isFinite(Number(distanceKm))) {
    return null;
  }
  const d = Number(distanceKm);
  if (d < 0.1) return '0.1 km';
  return `${d.toFixed(d >= 100 ? 0 : 1)} km`;
}

/**
 * Human-readable relative time ("2m ago", "3h ago", "2d ago").
 */
export function formatRelativeTime(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

/**
 * Format a date/time neatly for request details and neededBy display.
 */
export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  const date = new Date(dateInput);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/**
 * Convert a Date ISO string to <input type="datetime-local"> value.
 */
export function toDateTimeLocalValue(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

/**
 * Match quality label from Fuse.js score (0 = exact match, higher = fuzzier).
 */
export function getMatchQuality(score) {
  if (score === null || score === undefined || !Number.isFinite(Number(score))) {
    return null;
  }
  const s = Number(score);
  if (s <= 0.05) return { label: 'Exact match', tone: 'emerald' };
  if (s <= 0.25) return { label: 'Strong match', tone: 'sky' };
  return { label: 'Fuzzy match', tone: 'slate' };
}

/**
 * Nagpur MIDC preset coordinates from FRONTEND_GUIDE.md.
 */
export const MIDC_PRESETS = [
  { id: 'hingna', label: 'Hingna MIDC', lat: '21.092', lng: '78.985' },
  { id: 'butibori', label: 'Butibori MIDC', lat: '20.970', lng: '78.930' },
  { id: 'mihan', label: 'MIHAN', lat: '21.030', lng: '79.030' },
];

export const VALID_CONDITIONS = ['new', 'used', 'refurbished'];
export const VALID_URGENCIES = ['critical', 'high', 'medium', 'low'];
export const VALID_STATUSES = ['open', 'matched', 'fulfilled', 'cancelled'];
export const UPLOAD_ALLOWED_EXTENSIONS = ['.xlsx', '.xls', '.csv'];
export const UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
