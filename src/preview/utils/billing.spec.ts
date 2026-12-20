import { describe, it, expect } from 'vitest';
import { seed, day } from '../data/fixtures';
import { Payment } from '../models/billing';
import { parsePaise, postPayment } from './billing';

function setup() {
  const data = seed(0);
  const stay = data.stays[0];
  const pay = (change: Partial<Payment> = {}) =>
    postPayment(data, 0, 'Owner', day, {
      key: 'request-a',
      amount: 55001,
      method: 'Cash',
      stay,
      reference: '',
      ...change,
    });
  return { pay, data, stay };
}
describe('preview billing', () => {
  it('converts only exact rupees and paise', () => {
    expect(parsePaise('19.90')).toBe(1990);
    expect(parsePaise('0.01')).toBe(1);
    for (const raw of ['-3', '1.001', '1e3', '1,00', '', '90071992547410'])
      expect(parsePaise(raw)).toBeNaN();
  });
  it('replays an identical request once and rejects changed payloads', () => {
    const { data, pay, stay } = setup();
    const before = data.receipts.length;
    const first = pay();
    expect(pay()).toMatchObject({ replay: true, receipt: data.receipts[0] });
    expect(first).toMatchObject({ replay: false, receipt: data.receipts[0] });
    expect(pay({ amount: 55000 })).toHaveProperty('error');
    expect(data.receipts.length).toBe(before + 1);
    expect(data.cash).toBe(375001);
    expect(stay.due).toBe(64999);
  });
  it('protects remaining balance and rejects unsafe cash arithmetic', () => {
    const { data, pay, stay } = setup();
    for (const amount of [0, -1, 0.3, 120001, Infinity, NaN])
      expect(pay({ amount })).toHaveProperty('error');
    data.cash = Number.MAX_SAFE_INTEGER;
    expect(pay()).toHaveProperty('error');
    expect(stay.due).toBe(120000);
  });
  it('requires unique UPI references and preserves receipt balances', () => {
    const { data, pay, stay } = setup();
    expect(pay({ method: 'UPI', reference: '   ' })).toHaveProperty('error');
    pay({ method: 'UPI', reference: ' ABC123 ' });
    expect(pay({ method: 'UPI', key: 'b', reference: 'abc123' })).toHaveProperty('error');
    expect(data.cash).toBe(320000);
    pay({ key: 'c', amount: 64999 });
    expect(stay.due).toBe(0);
    expect(data.receipts[1].balance).toBe(64999);
    expect(data.receipts[0].balance).toBe(0);
  });
  it('rejects non-desk staff, future arrivals and other hotels', () => {
    const { data, pay, stay } = setup();
    expect(pay({ stay: data.stays[1] })).toHaveProperty('error');
    expect(pay({ stay: seed(1).stays[0] })).toHaveProperty('error');
    expect(
      postPayment(data, 0, 'Housekeeping', day, {
        key: 'x',
        amount: 1,
        method: 'Cash',
        reference: '',
        stay,
      }),
    ).toHaveProperty('error');
  });
  it('reconciles seeded charges to payments and open balances', () => {
    for (const site of [0, 1]) {
      const data = seed(site);
      for (const stay of data.stays) {
        const paid = data.receipts.filter((r) => r.stay === stay).reduce((sum, r) => sum + r.amount, 0);
        expect(stay.total - paid).toBe(stay.due);
      }
    }
  });
});
