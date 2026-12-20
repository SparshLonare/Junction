import { Building2, MapPin, PackageCheck, Tag } from 'lucide-react';
import { formatINR, getMatchQuality } from '../utils/format';
import { ConditionBadge, DistanceBadge, RoleBadge } from './Badges';
import { ContactButtons } from './ContactButtons';

export function PartCard({ part, currentUserId, contextNote = '' }) {
  const supplier = part.supplier || {};
  const isOwnStock = Boolean(currentUserId && supplier._id && String(supplier._id) === String(currentUserId));
  const quality = getMatchQuality(part.score);
  const priceLabel = formatINR(part.price);
  const isPriceOnRequest = priceLabel === 'Price on request';

  const waMessage =
    contextNote ||
    `Hi ${supplier.businessName || ''}, I saw "${part.name}"${
      part.partNumber ? ` (${part.partNumber})` : ''
    } listed on PartFinder. Is it currently available for urgent pickup?`;

  return (
    <article
      className={`flex h-full flex-col justify-between rounded-xl border bg-white p-4 shadow-xs transition hover:border-slate-300 hover:shadow-sm ${
        isOwnStock ? 'border-orange-200 ring-1 ring-orange-100' : 'border-slate-200'
      }`}
    >
      <div>
        {/* Top Row: badges */}
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <ConditionBadge condition={part.condition} />
            {isOwnStock && (
              <span className="inline-flex items-center gap-1 rounded-md border border-orange-200 bg-orange-50 px-2 py-0.5 text-xs font-semibold text-orange-700">
                <PackageCheck className="h-3 w-3" />
                Your stock
              </span>
            )}
            {quality && quality.label === 'Exact match' && (
              <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                Exact match
              </span>
            )}
          </div>
          <DistanceBadge distanceKm={part.distanceKm} />
        </div>

        {/* Title & Part Number */}
        <h3 className="text-base font-bold leading-snug text-slate-900">{part.name}</h3>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
          {part.partNumber && (
            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 font-mono font-medium text-slate-700">
              #{part.partNumber}
            </span>
          )}
          {part.category && (
            <span className="inline-flex items-center gap-1">
              <Tag className="h-3 w-3" />
              {part.category}
            </span>
          )}
        </div>

        {/* Price & Stock */}
        <div className="mt-4 flex items-end justify-between gap-3 border-t border-slate-100 pt-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">Unit price</p>
            <p
              className={`mt-0.5 font-bold tabular-nums ${
                isPriceOnRequest ? 'text-sm text-slate-500' : 'text-lg text-slate-900'
              }`}
            >
              {priceLabel}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">In stock</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-emerald-700 tabular-nums">
              {part.quantity} qty
            </p>
          </div>
        </div>
      </div>

      {/* Supplier info + Contact buttons */}
      <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-800">
              <Building2 className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{supplier.businessName || 'Supplier'}</span>
            </p>
            {supplier.area && (
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                <span>{supplier.area}</span>
              </p>
            )}
          </div>
          {supplier.role && <RoleBadge role={supplier.role} className="shrink-0" />}
        </div>

        <ContactButtons phone={supplier.phone} message={waMessage} compact />
      </div>
    </article>
  );
}
