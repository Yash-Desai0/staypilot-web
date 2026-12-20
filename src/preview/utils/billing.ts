import { validText } from './validation';
import { Payment, PaymentResult, Receipt } from '../models/billing';
import { Stay } from '../models/hotel';

export function parsePaise(raw: string): number {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(raw.trim());
  if (!match) return NaN;
  const amount = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(amount) ? amount : NaN;
}

export function receiptId(site: number, index: number) {
  return 'SP-' + (site + 1) + '-' + String(index).padStart(4, '0');
}

export function initialReceipts(site: number, stays: Stay[], today: string): Receipt[] {
  return stays
    .filter((stay) => stay.total > stay.due)
    .map((stay, i) => {
      const current = stay === stays[4];
      const id = receiptId(site, i + 1);
      return {
        id,
        key: id,
        stay,
        amount: stay.total - stay.due,
        balance: stay.due,
        actor: 'Demo desk',
        date: current ? today : stay.from,
        shift: current ? 2 : 1,
        method: current ? ('Cash' as const) : ('UPI' as const),
        reference: current ? '' : 'DEMO-' + id,
      };
    })
    .sort((a, b) => b.shift - a.shift || b.id.localeCompare(a.id));
}

interface Ledger {
  stays: Stay[];
  receipts: Receipt[];
  cash: number;
  opening: number;
  shift: number;
}

export function postPayment(
  data: Ledger,
  site: number,
  actor: string,
  date: string,
  input: Payment,
): PaymentResult {
  const { stay, key, amount, method } = input;
  if (!['Owner', 'Receptionist'].includes(actor) || !data.stays.includes(stay))
    return { error: 'This stay is not available at this desk.' };
  if (!key.trim()) return { error: 'Missing payment request ID.' };
  const reference = method === 'UPI' ? input.reference.trim() : '';
  const existing = data.receipts.find((r) => r.key === key);
  if (existing) {
    if (
      existing.stay !== stay ||
      existing.amount !== amount ||
      existing.method !== method ||
      existing.reference !== reference
    )
      return { error: 'The payment request has changed. Start a new payment.' };
    return { receipt: existing, replay: true };
  }
  if (stay.status !== 'In house') return { error: 'Only checked-in guests can make a payment.' };
  if (!Number.isSafeInteger(amount) || amount < 1)
    return { error: 'Enter a positive amount with up to two decimal places.' };
  if (amount > stay.due) return { error: 'Amount exceeds the remaining balance.' };
  if (method !== 'Cash' && method !== 'UPI') return { error: 'Select cash or UPI.' };
  if (method === 'UPI' && !validText(reference))
    return { error: 'Enter a UPI reference of 1 to 120 characters.' };
  if (reference && data.receipts.some((r) => r.reference.toUpperCase() === reference.toUpperCase()))
    return { error: 'That UPI reference has already been recorded at this hotel.' };
  const balance = stay.due - amount;
  const cash = data.cash + (method === 'Cash' ? amount : 0);
  if (!Number.isSafeInteger(balance) || !Number.isSafeInteger(data.opening + cash))
    return { error: 'This amount is too large.' };
  const receipt: Receipt = {
    ...input,
    reference,
    balance,
    actor,
    date,
    shift: data.shift,
    id: receiptId(site, data.receipts.length + 1),
  };
  data.cash = cash;
  stay.due = balance;
  data.receipts.unshift(receipt);
  return { receipt, replay: false };
}
