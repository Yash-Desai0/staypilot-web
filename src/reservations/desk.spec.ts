import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { Desk, hotelDate } from './desk';
import { DeskApi } from './desk-api';

describe('reservation workspace', () => {
  it('keeps the newest results when an older request completes late', async () => {
    const load = vi.fn();
    TestBed.configureTestingModule({providers: [{provide: DeskApi, useValue: {load}}]});
    const fixture = TestBed.createComponent(Desk);
    fixture.componentRef.setInput('hotel', 'central');
    const desk = fixture.componentInstance;
    let resolveOld!: (value: unknown) => void;
    load.mockReturnValueOnce(new Promise(resolve => resolveOld = resolve))
        .mockResolvedValueOnce({rooms: [{number:'205'}], stays: []});
    const first = desk.refresh();
    await desk.refresh();
    resolveOld({rooms: [{number:'204'}], stays: []});
    await first;
    expect(desk.rooms()[0].number).toBe('205');
  });

  it('uses the hotel date across UTC midnight boundaries', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-31T19:30:00Z'));
      expect(hotelDate()).toBe('2027-01-01');
      expect(hotelDate(1)).toBe('2027-01-02');
    } finally {
      vi.useRealTimers();
    }
  });
});
