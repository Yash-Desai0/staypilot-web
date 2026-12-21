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
