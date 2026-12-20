import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { it, expect, afterEach } from 'vitest';
import { App } from './app';

function setup() {
  TestBed.configureTestingModule({providers: [provideHttpClient(), provideHttpClientTesting()]});
  const fixture = TestBed.createComponent(App);
  const http = TestBed.inject(HttpTestingController);
  const me = http.expectOne('/api/v1/me');
  return {fixture, http, me};
}

afterEach(() => TestBed.inject(HttpTestingController).verify());

it('offers sign in for an anonymous browser', async () => {
  const {fixture, me} = setup();
  me.flush(null, {status:401, statusText:'Unauthorized'});
  await fixture.whenStable();
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Sign in');
  expect(fixture.componentInstance.error()).toBe('');
});

it('does not load the room directory for housekeeping', async () => {
  const {fixture, me} = setup();
  me.flush({name:'Nisha', hotels:[{id:'a',name:'Central',role:'HOUSEKEEPING'}]});
  await fixture.whenStable();
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Cleaning tasks');
  expect(fixture.nativeElement.textContent).not.toContain('Room directory');
});

it('discards a late response from the previously selected property', async () => {
  const {fixture, http, me} = setup();
  const a = {id:'a', name:'Central', role:'OWNER'} as const;
  const b = {id:'b', name:'Riverside', role:'OWNER'} as const;
  me.flush({name:'Asha',hotels:[a,b]});
  await Promise.resolve();
  const late = http.expectOne('/api/v1/hotels/a/directory');
  const switched = fixture.componentInstance.open(b);
  http.expectOne('/api/v1/hotels/b/directory').flush([{id:'2',number:'204',label:'Twin'}]);
  await switched;
  late.flush([{id:'1',number:'204',label:'King'}]);
  await fixture.whenStable();
  expect(fixture.componentInstance.rooms()[0].label).toBe('Twin');
});
