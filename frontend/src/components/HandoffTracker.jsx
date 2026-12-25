import { CheckCircle2, Copy, MapPin, Warehouse } from 'lucide-react';
import { toast } from 'sonner';
import { ContactButtons } from './ContactButtons';

const STEPS = [
  { key: 'accepted', label: 'Accepted' },
  { key: 'dropped', label: 'Dropped at hub' },
  { key: 'completed', label: 'Collected' },
];

export function HandoffTracker({ status, hub, codeLabel, code }) {
  const currentIdx =
    status === 'completed' ? 2 : status === 'dropped' ? 1 : 0;

  const handleCopy = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(String(code));
      toast.success(`${codeLabel} copied`);
    } catch {
      toast.error('Could not copy automatically. Please copy the code manually.');
    }
  };

  return (
    <div className="mt-4 space-y-4 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
      {/* Progress steps */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 sm:flex-nowrap">
        {STEPS.map((step, idx) => {
          const done = idx <= currentIdx;
          const isLast = idx === STEPS.length - 1;
          return (
            <div key={step.key} className="flex items-center gap-2 sm:flex-1 sm:last:flex-none">
              <div className="flex items-center gap-1.5">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    done
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-300 bg-white text-slate-400'
                  }`}
                >
                  {done ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                </span>
                <span
                  className={`text-[11px] font-semibold whitespace-nowrap sm:text-xs ${
                    done ? 'text-emerald-950' : 'text-slate-500'
                  }`}
                >
                  {step.label}
                </span>
              </div>
              {!isLast && (
                <div
                  className={`hidden h-0.5 flex-1 rounded sm:block ${
                    idx < currentIdx ? 'bg-emerald-500' : 'bg-slate-200'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Hub + Copyable Code */}
      <div className="grid gap-3 sm:grid-cols-2">
        {hub && (
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <Warehouse className="h-3.5 w-3.5 text-orange-600" />
              Neutral Broker Hub
            </p>
            <p className="mt-1.5 text-sm font-bold text-slate-900">{hub.businessName}</p>
            {hub.area && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-600">
                <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                {hub.area}
              </p>
            )}
            {hub.phone && (
              <div className="mt-2.5">
                <ContactButtons
                  phone={hub.phone}
                  message={`Hi ${hub.businessName}, coordinating a PartFinder hub parcel exchange.`}
                  compact
                  showNumber
                />
              </div>
            )}
          </div>
        )}

        {code && (
          <div className="flex flex-col justify-between rounded-xl border border-slate-900 bg-slate-900 p-3.5 text-white">
            <p className="text-[11px] font-bold uppercase tracking-wider text-orange-400">
              {codeLabel}
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="font-mono text-2xl font-extrabold tracking-[0.18em] text-white tabular-nums sm:text-3xl sm:tracking-[0.2em]">
                {code}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </button>
            </div>
            <p className="mt-2 text-[11px] text-slate-300">
              Show this code to hub staff only. Never share your company name.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
