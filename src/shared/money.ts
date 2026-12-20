const rupees = new Intl.NumberFormat('en-IN');
export function money(paise: number) {
  // Keep integer paise exact even when converting to floating-point rupees would round.
  const absolute = Math.abs(paise);
  const remainder = absolute % 100;
  const whole = (absolute - remainder) / 100;
  return (
    '₹' +
    (paise < 0 ? '-' : '') +
    rupees.format(whole) +
    (remainder ? '.' + String(remainder).padStart(2, '0') : '')
  );
}
export function parsePaise(raw: string): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(raw.trim());
  if (!match) return NaN;
  const amount = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : NaN;
}
