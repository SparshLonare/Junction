import { AlertTriangle, Clock, MapPin, ShieldCheck, Wrench, Factory, Store, Lock } from 'lucide-react';
import { formatDistance } from '../utils/format';

const URGENCY_STYLES = {
  critical: {
    classes: 'bg-red-50 text-red-700 border-red-200 ring-red-500/20',
    dot: 'bg-red-500 animate-pulse',
    label: 'Critical',
    Icon: AlertTriangle,
  },
  high: {
    classes: 'bg-orange-50 text-orange-700 border-orange-200',
    dot: 'bg-orange-500',
    label: 'High',
    Icon: AlertTriangle,
  },
  medium: {
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    label: 'Medium',
    Icon: Clock,
  },
  low: {
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500',
    label: 'Low',
    Icon: Clock,
  },
};

const STATUS_STYLES = {
  open: {
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
    dot: 'bg-blue-500',
    label: 'Open',
  },
  matched: {
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
    label: 'Matched',
  },
  fulfilled: {
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    label: 'Fulfilled',
  },
  cancelled: {
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
    label: 'Cancelled',
  },
};

const CONDITION_STYLES = {
  new: {
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    label: 'New',
    Icon: ShieldCheck,
  },
  refurbished: {
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
    label: 'Refurbished',
    Icon: Wrench,
  },
  used: {
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    label: 'Used',
    Icon: Wrench,
  },
};

export function UrgencyBadge({ urgency, className = '' }) {
  const cfg = URGENCY_STYLES[urgency] || URGENCY_STYLES.medium;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide uppercase ${cfg.classes} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function StatusBadge({ status, className = '' }) {
  const cfg = STATUS_STYLES[status] || STATUS_STYLES.open;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${cfg.classes} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}

export function ConditionBadge({ condition, className = '' }) {
  const cfg = CONDITION_STYLES[condition] || CONDITION_STYLES.new;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${cfg.classes} ${className}`}
    >
      {cfg.label}
    </span>
  );
}

export function RoleBadge({ role, className = '' }) {
  if (role === 'supplier') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-orange-700 ${className}`}
      >
        <Store className="h-3 w-3" />
        Supplier
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-700 ${className}`}
    >
      <Factory className="h-3 w-3" />
      Factory
    </span>
  );
}

export function DistanceBadge({ distanceKm, className = '' }) {
  const label = formatDistance(distanceKm);
  if (!label) {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-500 ${className}`}
        title="Coordinates not available for distance calculation"
      >
        <MapPin className="h-3 w-3" />
        Distance n/a
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700 tabular-nums ${className}`}
    >
      <MapPin className="h-3 w-3 text-orange-600" />
      {label}
    </span>
  );
}

export function AnonymousBadge({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-white ${className}`}
    >
      <Lock className="h-3 w-3 text-orange-400" />
      Anonymous
    </span>
  );
}

export function PrivateBadge({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border border-slate-300 bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 ${className}`}
      title="Hidden from public search. Only routed privately through Blind Match."
    >
      <Lock className="h-3 w-3 text-slate-600" />
      Private
    </span>
  );
}

const BLIND_STATUS_STYLES = {
  invited: {
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500',
    label: 'Invited',
  },
  offered: {
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dot: 'bg-indigo-500',
    label: 'Offer Sent',
  },
  declined: {
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
    label: 'Declined',
  },
  accepted: {
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    label: 'Accepted',
  },
  rejected: {
    classes: 'bg-slate-100 text-slate-600 border-slate-200',
    dot: 'bg-slate-400',
    label: 'Not Selected',
  },
  dropped: {
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    label: 'Dropped at Hub',
  },
  completed: {
    classes: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    dot: 'bg-emerald-600',
    label: 'Completed',
  },
};

export function BlindStatusBadge({ status, labelOverride = '', className = '' }) {
  const cfg = BLIND_STATUS_STYLES[status] || BLIND_STATUS_STYLES.invited;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classes} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {labelOverride || cfg.label}
    </span>
  );
}
