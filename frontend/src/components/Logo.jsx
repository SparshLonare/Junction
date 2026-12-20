import { Cog } from 'lucide-react';

export function Logo({ dark = false, compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-orange-500 shadow-sm ring-1 ring-slate-800">
        <Cog className="h-5 w-5" strokeWidth={2.2} />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-orange-500" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={`text-base font-extrabold tracking-tight ${
              dark ? 'text-white' : 'text-slate-900'
            }`}
          >
            Part<span className="text-orange-600">Finder</span>
          </span>
          <span
            className={`mt-0.5 text-[10px] font-semibold uppercase tracking-[0.14em] ${
              dark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Nagpur MIDC
          </span>
        </span>
      )}
    </span>
  );
}
