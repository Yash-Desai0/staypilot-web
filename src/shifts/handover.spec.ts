import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { expect, it, vi } from 'vitest';
import { Handover } from './handover';
import { ShiftApi } from './shift-api';
import { PaymentApi } from '../billing/payment-api';

function setup() {
  const drawer = {
    shiftId: 'one',
    revision: 2,
    openingPaise: 0,
    cashPaise: 200000,
    upiPaise: 0,
    expectedPaise: 200000,
  };
  const api = {
    current: vi.fn().mockResolvedValue({ drawer, pending: [], asOf: '2026-12-21T09:00:00Z' }),
    history: vi.fn().mockResolvedValue([]),
    close: vi.fn().mockResolvedValue({ closedId: 'one' }),
    compare: vi.fn().mockResolvedValue({ snapshot: { id: 'one' }, items: [], raised: [] }),
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: ShiftApi, useValue: api },
      { provide: PaymentApi, useValue: {} },
    ],
  });
  const fixture = TestBed.createComponent(Handover);
  fixture.componentRef.setInput('hotel', 'central');
  fixture.componentRef.setInput('owner', true);
  return { view: fixture.componentInstance, api, drawer };
}

it('requires explicit confirmation and sends only one count with the reviewed revision', async () => {
  const { view, api, drawer } = setup();
  await view.refresh();
  view.count = '1950.05';
  view.close();
  expect(api.close).not.toHaveBeenCalled();
  await Promise.all([view.close(), view.close()]);
  expect(api.close).toHaveBeenCalledExactlyOnceWith('central', drawer, 195005);
});

it('requires fresh review after a failed refresh or revision conflict', async () => {
  const { view, api } = setup();
  await view.refresh();
  view.count = '1950';
  view.close();
  api.current.mockRejectedValueOnce(new HttpErrorResponse({ status: 503 }));
  await view.refresh();
  expect(view.stale()).toBe(true);
  expect(view.confirming).toBe(false);
  view.close();
  await view.close();
  expect(api.close).not.toHaveBeenCalled();
  await view.refresh();
  expect(view.stale()).toBe(false);
  expect(view.count).toBe('1950');
  api.close.mockRejectedValueOnce(new HttpErrorResponse({ status: 409 }));
  view.close();
  await view.close();
  expect(view.stale()).toBe(true);
  expect(view.confirming).toBe(false);
});

it('clears a draft when another desk opens a new shift and rejects invalid counts', async () => {
  const { view, api, drawer } = setup();
  await view.refresh();
  for (const bad of ['', '-1', '0.001', '1e3']) {
    view.count = bad;
    view.close();
    expect(view.confirming).toBe(false);
  }
  view.count = '0';
  view.close();
  expect(view.confirming).toBe(true);
  api.current.mockResolvedValueOnce({ drawer: { ...drawer, shiftId: 'next' } });
  await view.refresh();
  expect(view.count).toBe('');
  expect(view.confirming).toBe(false);
});
