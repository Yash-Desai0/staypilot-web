import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { routes } from './access/routes';
import { provideApi } from './core/providers';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { it, expect, afterEach } from 'vitest';
import { App } from './app';
import { OperationsApi } from './operations/operations-api';

function setup() {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      provideApi(),
      provideHttpClientTesting(),
      { provide: OperationsApi, useValue: { tasks: async () => [] } },
    ],
  });
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const http = TestBed.inject(HttpTestingController);
  const me = http.expectOne('/api/v1/me');
  return { fixture, http, me };
}

afterEach(() => TestBed.inject(HttpTestingController).verify());

it('recovers an unavailable session without treating it as anonymous', async () => {
  const { fixture, http, me } = setup();
  me.flush(null, { status: 503, statusText: 'Unavailable' });
  await fixture.whenStable();
  expect(TestBed.inject(Router).url).toBe('/retry');
  const retry = fixture.componentInstance.session.restore();
  http.expectOne('/api/v1/me').flush({ name: 'Mohan', hotels: [] });
  await retry;
  await fixture.whenStable();
  expect(TestBed.inject(Router).url).toBe('/unassigned');
  expect(fixture.nativeElement.querySelector('app-desk')).toBeNull();
});

it('rejects unassigned hotels and fails closed on a missing CSRF response', async () => {
  const { fixture, http, me } = setup();
  const session = fixture.componentInstance.session;
  me.flush({
    name: 'Nisha',
    hotels: [{ id: 'a', role: 'HOUSEKEEPING', name: 'Central' }],
  });
  await fixture.whenStable();
  await session.select('other');
  http.expectNone('/api/v1/csrf');
  const selection = session.select('a');
  http.expectOne('/api/v1/csrf').flush(null, { status: 503, statusText: 'Offline' });
  await selection;
  http.expectNone('/api/v1/hotels/a/select');
  expect(session.retryNeeded()).toBe(true);
});

it('drops access when an authenticated selection expires', async () => {
  const { fixture, http, me } = setup();
  const session = fixture.componentInstance.session;
  me.flush({
    name: 'Nisha',
    hotels: [{ id: 'a', role: 'HOUSEKEEPING', name: 'Central' }],
  });
  await fixture.whenStable();
  const selection = session.select('a');
  http.expectOne('/api/v1/csrf').flush({ token: 'synthetic' });
  const request = http.expectOne('/api/v1/hotels/a/select');
  expect(request.request.headers.get('X-CSRF-TOKEN')).toBe('synthetic');
  request.flush(null, { status: 401, statusText: 'Expired' });
  await selection;
  await fixture.whenStable();
  expect(session.profile()).toBeNull();
  expect(TestBed.inject(Router).url).toBe('/sign-in');
});

it('offers sign in for an anonymous browser', async () => {
  const { fixture, me } = setup();
  me.flush(null, { status: 401, statusText: 'Unauthorized' });
  await Promise.resolve();
  await fixture.whenStable();
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Sign in');
  expect(fixture.componentInstance.session.retryNeeded()).toBe(false);
});

it('does not load the room directory for housekeeping', async () => {
  const { fixture, me } = setup();
  me.flush({
    name: 'Nisha',
    hotels: [{ id: 'a', name: 'Central', role: 'HOUSEKEEPING' }],
  });
  await Promise.resolve();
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
  const app = fixture.componentInstance.session;
  const first = app.select(a.id);
  http.expectOne('/api/v1/csrf').flush({ token: 'synthetic' });
  await Promise.resolve();
  await Promise.resolve();
  const late = http.expectOne('/api/v1/hotels/a/select');
  const refresh = app.restore();
  http.expectOne('/api/v1/me').flush({ name: 'Asha', hotels: [b] });
  await refresh;
  late.flush(null, { status: 401, statusText: 'Unauthorized' });
  await first;
  expect(app.hotel()?.id).toBe('b');
  expect(app.retryNeeded()).toBe(false);
  expect(app.busy()).toBe(false);
});
it('reports a failed desk load once through the shared toast', async () => {
  const { fixture, http, me } = setup();
  me.flush({
    name: 'Asha',
    hotels: [{ id: 'a', name: 'Central', role: 'OWNER' }],
  });
  await Promise.resolve();
  await fixture.whenStable();
  fixture.detectChanges();
  const rooms = http.expectOne((req) => req.url.endsWith('/rooms'));
  http.expectOne((req) => req.url.endsWith('/stays')).flush([]);
  rooms.flush({ detail: 'Rooms unavailable' }, { status: 503, statusText: 'Unavailable' });
  await Promise.resolve();
  await fixture.whenStable();
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent.match(/Rooms unavailable/g)).toHaveLength(1);
  expect(fixture.nativeElement.querySelector('sp-toast-host [role=alert]')).toBeTruthy();
});

it('shows only one server error for failed login and keeps anonymous startup quiet', async () => {
  const { fixture, http, me } = setup();
  me.flush(null, { status: 401, statusText: 'Unauthorized' });
  await Promise.resolve();
  await fixture.whenStable();
  fixture.detectChanges();
  expect(fixture.nativeElement.querySelector('[role=alert]')).toBeNull();

  const login = fixture.componentInstance.session.login('Demo', 'synthetic');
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
