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
