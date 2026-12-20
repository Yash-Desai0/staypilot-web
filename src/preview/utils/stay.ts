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
export function nights(from: string, to: string) {
  return (Date.parse(to) - Date.parse(from)) / 86400000;
}
