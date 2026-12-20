import { useEffect, useState } from 'react';
import { Activity, CheckCircle2, Clock, AlertCircle, Gauge, Info } from 'lucide-react';
import { api } from '../api/client';

export function StatsStrip({ className = '', compact = false }) {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getStats()
      .then((data) => {
        if (!active) return;
        setStats(data);
        setError('');
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Unable to load live stats');
      })
      .finally(() => {
        if (!active) return;
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className={`grid grid-cols-2 gap-3 sm:grid-cols-4 ${className}`}>
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="animate-pulse rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="h-3 w-20 rounded bg-slate-200" />
            <div className="mt-3 h-7 w-14 rounded bg-slate-200" />
            <div className="mt-2 h-2.5 w-28 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        className={`flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 ${className}`}
      >
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold">Live stats unavailable</p>
          <p className="text-xs text-amber-800">{error}</p>
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const avgResponse =
    stats.avgFirstResponseMinutes === null || stats.avgFirstResponseMinutes === undefined
      ? '—'
      : `${stats.avgFirstResponseMinutes} min`;

  const avgHelper =
    stats.avgFirstResponseMinutes === null || stats.avgFirstResponseMinutes === undefined
      ? 'No responses yet'
      : 'First supplier reply';

  const baselineHours = stats.baselineHours ?? 48;

  const cards = [
    {
      label: 'Open urgent requests',
      value: stats.openRequests ?? 0,
      helper: `${stats.totalRequests ?? 0} total posted`,
      icon: Activity,
      tone: 'orange',
    },
    {
      label: 'Fulfilled requests',
      value: stats.fulfilledRequests ?? 0,
      helper: 'Parts sourced locally',
      icon: CheckCircle2,
      tone: 'emerald',
    },
    {
      label: 'Avg first response',
      value: avgResponse,
      helper: avgHelper,
      icon: Clock,
      tone: 'sky',
    },
    {
      label: 'Estimated hours saved',
      value: `${stats.estimatedHoursSaved ?? 0}h`,
      helper: `Estimate vs. ${baselineHours}h baseline`,
      icon: Gauge,
      tone: 'slate',
      isEstimate: true,
    },
  ];

  const toneStyles = {
    orange: 'bg-orange-50 text-orange-600 border-orange-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    sky: 'bg-sky-50 text-sky-600 border-sky-100',
    slate: 'bg-slate-100 text-slate-700 border-slate-200',
  };

  return (
    <div className={className}>
      <div className={`grid grid-cols-2 gap-3 lg:grid-cols-4 ${compact ? 'gap-2.5' : 'sm:gap-4'}`}>
        {cards.map(({ label, value, helper, icon: Icon, tone, isEstimate }) => (
          <div
            key={label}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-slate-600">{label}</p>
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${toneStyles[tone]}`}
              >
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>
            <div className="mt-2.5">
              <p className="text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
                {value}
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                {isEstimate && <Info className="h-3 w-3 shrink-0 text-slate-400" />}
                <span>{helper}</span>
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
