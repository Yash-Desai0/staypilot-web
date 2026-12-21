import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { it, expect, vi } from 'vitest';
import { urgency } from './arrival';
import { OperationsApi } from './operations-api';
import { OperationsPanel } from './operations-panel';

it('begins the arrival alert exactly one hour before arrival, including across midnight', () => {
  const due = '2026-12-22T00:15:00+05:30';
  const at = Date.parse(due);
  expect(urgency(due, at - 61 * 60000)).toBe('');
  expect(urgency(due, at - 60 * 60000)).toBe('Due within 1h');
  expect(urgency(due, at)).toBe('Arrival due');
  expect(urgency(null, at)).toBe('');
});

it('hides older events on an exact final page and follows the server cursor once', async () => {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const http = TestBed.inject(HttpTestingController);
  const fixture = TestBed.createComponent(OperationsPanel);
  fixture.componentRef.setInput('hotel', 'central');
  fixture.componentRef.setInput('activity', true);
  const panel = fixture.componentInstance;
  const url = '/api/v1/hotels/central/events';
  const rows = Array.from({ length: 30 }, (_, i) => ({ id: 60 - i }));
  const first = panel.load();
  http.expectOne(url).flush(rows, { headers: { 'X-Next-Cursor': '31' } });
  await first;
  expect(panel.more()).toBe(true);
  const second = panel.load(true);
  http.expectOne(url + '?cursor=31').flush(rows.map((row) => ({ id: row.id - 30 })));
  await second;
  expect(panel.events()).toHaveLength(60);
  expect(panel.more()).toBe(false);
  http.verify();
});

it('requires confirmation, blocks repeat clicks and refreshes stale cleaning tasks', async () => {
  const task = {
    taskId: 'task',
    roomNumber: '204',
    version: 1,
    state: 'DIRTY' as const,
    dueAt: null,
  };
  const api = {
    tasks: vi.fn().mockResolvedValue([task]),
    ready: vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ eventId: 1 }),
  };
  TestBed.configureTestingModule({ providers: [{ provide: OperationsApi, useValue: api }] });
  const fixture = TestBed.createComponent(OperationsPanel);
  fixture.componentRef.setInput('hotel', 'central');
  const panel = fixture.componentInstance;
  await panel.load();
  await panel.ready(task);
  expect(api.ready).not.toHaveBeenCalled();
  await Promise.all([panel.ready(task), panel.ready(task)]);
  expect(api.ready).toHaveBeenCalledOnce();
  expect(panel.stale()).toBe(true);
  await panel.ready(task);
  expect(api.ready).toHaveBeenCalledOnce();
  await panel.load();
  api.tasks.mockResolvedValue([]);
  await panel.ready(task);
  await panel.ready(task);
  expect(panel.tasks()).toEqual([]);
  expect(panel.stale()).toBe(false);
});
