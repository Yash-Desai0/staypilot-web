import { feedbackInterceptor } from './feedback/feedback.interceptor';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { it, expect, afterEach } from 'vitest';
import { App } from './app';

function setup() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(withInterceptors([feedbackInterceptor])), provideHttpClientTesting()],
  });
  const fixture = TestBed.createComponent(App);
  const http = TestBed.inject(HttpTestingController);
  const me = http.expectOne('/api/v1/me');
  return { fixture, http, me };
}

afterEach(() => TestBed.inject(HttpTestingController).verify());

it('offers sign in for an anonymous browser', async () => {
  const { fixture, me } = setup();
  me.flush(null, { status: 401, statusText: 'Unauthorized' });
  await fixture.whenStable();
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Sign in');
  expect(fixture.componentInstance.retryNeeded()).toBe(false);
});

it('does not load the room directory for housekeeping', async () => {
  const { fixture, me } = setup();
  me.flush({ name: 'Nisha', hotels: [{ id: 'a', name: 'Central', role: 'HOUSEKEEPING' }] });
  await fixture.whenStable();
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Cleaning tasks');
  expect(fixture.nativeElement.textContent).not.toContain('Room directory');
});

it('ignores a late failed hotel selection after switching property', async () => {
  const { fixture, http, me } = setup();
  const a = { id: 'a', name: 'Central', role: 'HOUSEKEEPING' } as const;
  const b = { id: 'b', name: 'Riverside', role: 'HOUSEKEEPING' } as const;
  me.flush({ name: 'Asha', hotels: [a, b] });
  await fixture.whenStable();
  const app = fixture.componentInstance;
  const first = app.open(a, true);
  http.expectOne('/api/v1/csrf').flush({ token: 'synthetic' });
  await Promise.resolve();
  await Promise.resolve();
  const late = http.expectOne('/api/v1/hotels/a/select');
  await app.open(b);
  late.flush(null, { status: 401, statusText: 'Unauthorized' });
  await first;
  expect(app.hotel()?.id).toBe('b');
  expect(app.retryNeeded()).toBe(false);
  expect(app.busy()).toBe(false);
});
it('reports a failed desk load once through the shared toast', async () => {
  const { fixture, http, me } = setup();
  me.flush({ name: 'Asha', hotels: [{ id: 'a', name: 'Central', role: 'OWNER' }] });
  await fixture.whenStable();
  fixture.detectChanges();
  const rooms = http.expectOne(req => req.url.endsWith('/rooms'));
  http.expectOne(req => req.url.endsWith('/stays')).flush([]);
  rooms.flush({ detail: 'Rooms unavailable' }, { status: 503, statusText: 'Unavailable' });
  await fixture.whenStable();
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent.match(/Rooms unavailable/g)).toHaveLength(1);
  expect(fixture.nativeElement.querySelector('sp-toast-host [role=alert]')).toBeTruthy();
});

it('shows only one server error for failed login and keeps anonymous startup quiet', async () => {
  const { fixture, http, me } = setup();
  me.flush(null, { status: 401, statusText: 'Unauthorized' });
  await fixture.whenStable();
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelector('[role=alert]')).toBeNull();
  const input = document.createElement('input');
  const login = fixture.componentInstance.login(new Event('submit'), 'Demo', input);
  http.expectOne('/api/v1/csrf').flush({ token: 'synthetic' });
  await Promise.resolve();
  await Promise.resolve();
  http
    .expectOne('/api/v1/session')
    .flush({ message: 'Check your login' }, { status: 401, statusText: 'Unauthorized' });
  await login;
  fixture.detectChanges();
  const alerts = fixture.nativeElement.querySelectorAll('[role=alert]');
  expect(alerts).toHaveLength(1);
  expect(alerts[0].textContent.trim()).toBe('Check your login');
});
