import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { expect, it, vi } from 'vitest';
import { GuestBill } from './guest-bill';
import { OperationsApi } from '../operations/operations-api';
import { PaymentApi } from './payment-api';

function setup() {
  const api = { load: vi.fn(), post: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      { provide: PaymentApi, useValue: api },
      { provide: OperationsApi, useValue: {} },
    ],
  });
  const fixture = TestBed.createComponent(GuestBill);
  fixture.componentRef.setInput('hotel', 'central');
  fixture.componentRef.setInput('room', '204');
  fixture.componentRef.setInput('stay', { id: 'stay', status: 'CHECKED_IN' });
  const view = fixture.componentInstance;
  view.bill.set({ totalPaise: 320000, duePaise: 320000, receipts: [] });
  return { view, api };
}

it('keeps the same request after a lost response and blocks a double click', async () => {
  const { view, api } = setup();
  api.post
    .mockRejectedValueOnce(new HttpErrorResponse({ status: 0 }))
    .mockResolvedValueOnce({ id: 'original' });
  api.load.mockResolvedValue({ totalPaise: 320000, duePaise: 120000, receipts: [] });
  view.amount = '2000';
  view.review();
  await Promise.all([view.confirm(), view.confirm()]);
  expect(api.post).toHaveBeenCalledTimes(1);
  expect(view.uncertain()).toBe(true);
  await view.confirm();
  expect(api.post.mock.calls[1]).toEqual(api.post.mock.calls[0]);
  expect(view.selected()).toBe('original');
  expect(view.bill()?.duePaise).toBe(120000);
  expect(view.pending()).toBeNull();
});

it('rejects invalid decimal amounts and references before confirmation', () => {
  const { view } = setup();
  for (const amount of ['-1', '0', '0.001', '1e2', '3200.01']) {
    view.amount = amount;
    view.review();
    expect(view.pending()).toBeNull();
  }
  view.method = 'UPI';
  view.amount = '0.01';
  view.reference = '  ';
  view.review();
  expect(view.pending()).toBeNull();
  view.reference = ' DEMO-100 ';
  view.review();
  expect(view.pending()?.payment).toEqual({ method: 'UPI', reference: 'DEMO-100', amountPaise: 1 });
});

it('refreshes changed balances without losing the draft', async () => {
  const { view, api } = setup();
  api.post.mockRejectedValue(new HttpErrorResponse({ status: 422 }));
  api.load.mockResolvedValue({ totalPaise: 320000, duePaise: 100, receipts: [] });
  view.amount = '10.25';
  view.review();
  await view.confirm();
  expect(view.amount).toBe('10.25');
  expect(view.bill()?.duePaise).toBe(100);
  expect(view.pending()).toBeNull();
});
