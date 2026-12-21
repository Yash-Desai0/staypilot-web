import { TestBed } from '@angular/core/testing';
import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { it, expect, afterEach, vi } from 'vitest';
import { ToastService } from './toast.service';
import { feedbackInterceptor, SILENT_REQUEST } from './feedback.interceptor';
import { ToastHost } from './toast-host';
function setup() {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([feedbackInterceptor])),
      provideHttpClientTesting(),
    ],
  });
  return {
    client: TestBed.inject(HttpClient),
    http: TestBed.inject(HttpTestingController),
    toast: TestBed.inject(ToastService),
  };
}
afterEach(() => {
  vi.useRealTimers();
});
it('uses the response message without changing the payload, suppresses repeats and queues different text', () => {
  const { client, http, toast } = setup();
  const url = '/api/v1/stays';
  for (const message of ['Booked', ' Booked ', 'Updated', 'Updated']) {
    const body = { success: true, message, data: { id: 7 } };
    client.post(url, {}).subscribe((result) => expect(result).toEqual(body));
    http.expectOne(url).flush(body);
  }
  expect(toast.current()).toEqual({ severity: 'success', message: 'Booked' });
  toast.dismiss();
  expect(toast.current()?.message).toBe('Updated');
  toast.dismiss();
  expect(toast.current()).toBeNull();
  http.verify();
});
it('reads Spring problem detail and keeps the original HTTP error', () => {
  const { client, http, toast } = setup();
  let status = 0;
  client.post('/api/v1/stays', {}).subscribe({ error: (e) => (status = e.status) });
  http
    .expectOne('/api/v1/stays')
    .flush({ detail: 'Room unavailable' }, { status: 409, statusText: 'Conflict' });
  expect(status).toBe(409);
  expect(toast.current()).toEqual({ severity: 'error', message: 'Room unavailable' });
});
it('honors error message and reports business failure with no success toast', () => {
  const { client, http, toast } = setup();
  client.post('/api/save', {}).subscribe();
  http.expectOne('/api/save').flush({ success: false, message: 'Already closed' });
  expect(toast.current()).toEqual({ severity: 'error', message: 'Already closed' });
  client.put('/api/update', {}).subscribe({ error: () => {} });
  http
    .expectOne('/api/update')
    .flush({ message: 'Invalid amount', detail: 'Other' }, { status: 422, statusText: 'Invalid' });
  toast.dismiss();
  expect(toast.current()?.message).toBe('Invalid amount');
});
it('suppresses reads, silent requests, anonymous startup, stale replies and empty responses', () => {
  const { client, http, toast } = setup();
  client.get('/api/list').subscribe();
  http.expectOne('/api/list').flush({ message: 'Loaded' });
  client
    .post('/api/auto', {}, { context: new HttpContext().set(SILENT_REQUEST, true) })
    .subscribe();
  http.expectOne('/api/auto').flush({ message: 'Silent' });
  client.get('/api/v1/me').subscribe({ error: () => {} });
  http.expectOne('/api/v1/me').flush(null, { status: 401, statusText: 'Unauthorized' });
  client.delete('/api/item').subscribe();
  http.expectOne('/api/item').flush(null, { status: 204, statusText: 'No content' });
  client.post('/api/old', {}).subscribe();
  toast.clear();
  http.expectOne('/api/old').flush({ message: 'Old hotel' });
  expect(toast.current()).toBeNull();
});
it('falls back for non-JSON failures without echoing technical text', () => {
  const { client, http, toast } = setup();
  client.post('/api/v1/session', {}).subscribe({ error: () => {} });
  http
    .expectOne('/api/v1/session')
    .flush('<html>Internal details</html>', { status: 401, statusText: 'Unauthorized' });
  expect(toast.current()?.message).toBe('Incorrect username or password.');
});
it('renders plain text, pauses and expires the toast', () => {
  vi.useFakeTimers();
  const { toast } = setup();
  const fixture = TestBed.createComponent(ToastHost);
  toast.show('error', '<b>Check count</b>');
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelector('[role=alert]').textContent.trim()).toBe(
    '<b>Check count</b>',
  );
  expect(fixture.nativeElement.querySelector('b')).toBeNull();
  toast.pause();
  vi.advanceTimersByTime(9000);
  expect(toast.current()).not.toBeNull();
  toast.resume();
  vi.advanceTimersByTime(8000);
  expect(toast.current()).toBeNull();
});

it('removes obsolete success notifications on a new form while preserving errors', () => {
  vi.useFakeTimers();
  const { toast } = setup();
  toast.show('success', 'Checked out');
  toast.show('error', 'Refresh required');
  toast.show('success', 'Shift closed');
  toast.show('error', 'Retry');
  toast.dismissSuccesses();
  expect(toast.current()?.message).toBe('Refresh required');
  expect(toast.pending()).toBe(1);
  vi.advanceTimersByTime(8000);
  expect(toast.current()?.message).toBe('Retry');
});

it('drains mixed bursts in order, cancels old timers and clears the queue', () => {
  vi.useFakeTimers();
  const { toast } = setup();
  toast.show('success', 'Saved');
  for (let i = 0; i < 50; i++) toast.show('error', 'Conflict ' + i);
  toast.show('error', 'Conflict 1');
  expect(toast.pending()).toBe(50);
  vi.advanceTimersByTime(4500);
  expect(toast.current()?.message).toBe('Conflict 0');
  vi.advanceTimersByTime(7900);
  toast.dismiss();
  vi.advanceTimersByTime(100);
  expect(toast.current()?.message).toBe('Conflict 1');
  toast.dismissAll();
  expect(toast.pending()).toBe(0);
  expect(toast.current()).toBeNull();
  toast.show('success', 'Saved');
  vi.advanceTimersByTime(4500);
  expect(toast.current()).toBeNull();
});
