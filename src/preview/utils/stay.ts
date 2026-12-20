export function money(paise: number) {
  return '₹' + (paise / 100).toLocaleString('en-IN', { minimumFractionDigits: paise % 100 ? 2 : 0 });
}
export function nights(from: string, to: string) {
  return (Date.parse(to) - Date.parse(from)) / 86400000;
}
