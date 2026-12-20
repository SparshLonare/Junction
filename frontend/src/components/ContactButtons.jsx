import { Phone, MessageCircle } from 'lucide-react';
import { buildTelLink, buildWhatsAppLink, formatPhone } from '../utils/contact';

export function ContactButtons({
  phone,
  message = '',
  compact = false,
  showNumber = false,
  className = '',
}) {
  const telHref = buildTelLink(phone);
  const waHref = buildWhatsAppLink(phone, message);

  if (!telHref && !waHref) {
    return <span className="text-xs text-slate-400">No phone listed</span>;
  }

  const baseSize = compact
    ? 'px-2.5 py-1.5 text-xs gap-1.5'
    : 'px-3.5 py-2 text-xs sm:text-sm gap-1.5';

  return (
    <div className={`flex flex-wrap items-center gap-2 ${className}`}>
      {telHref && (
        <a
          href={telHref}
          className={`inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white font-semibold text-slate-800 shadow-xs transition hover:border-slate-400 hover:bg-slate-50 active:scale-[0.98] ${baseSize}`}
        >
          <Phone className="h-3.5 w-3.5 shrink-0 text-slate-700" />
          <span>{showNumber ? formatPhone(phone) : 'Call'}</span>
        </a>
      )}
      {waHref && (
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          className={`inline-flex items-center justify-center rounded-lg border border-emerald-600 bg-emerald-600 font-semibold text-white shadow-xs transition hover:bg-emerald-700 active:scale-[0.98] ${baseSize}`}
        >
          <MessageCircle className="h-3.5 w-3.5 shrink-0" />
          <span>WhatsApp</span>
        </a>
      )}
    </div>
  );
}
