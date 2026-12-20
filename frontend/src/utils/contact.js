/**
 * Normalize an Indian phone number for WhatsApp wa.me links.
 * Rule from FRONTEND_GUIDE.md:
 * - Strip non-digits
 * - 12 digits starting with 91 -> use directly
 * - 11 digits starting with 0 -> drop leading 0 and prepend 91
 * - Otherwise prepend 91
 */
export function normalizeWhatsAppNumber(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `91${digits.slice(1)}`;
  }
  return `91${digits}`;
}

/**
 * Build a tel: URI with sanitized digits (preserving leading + if present).
 */
export function buildTelLink(phone) {
  const raw = String(phone || '').trim();
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return raw.startsWith('+') ? `tel:+${digits}` : `tel:${digits}`;
}

/**
 * Build a https://wa.me/91... link with an optional pre-filled message.
 */
export function buildWhatsAppLink(phone, message = '') {
  const waNum = normalizeWhatsAppNumber(phone);
  if (!waNum) return '';
  const encoded = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${waNum}${encoded}`;
}

/**
 * Format phone nicely for display.
 */
export function formatPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length === 10) {
    return `${digits.slice(0, 5)} ${digits.slice(5)}`;
  }
  if (digits.length === 12 && digits.startsWith('91')) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return phone || '—';
}
