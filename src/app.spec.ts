import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { it, expect, afterEach } from 'vitest';
import { App } from './app';

function setup() {
  TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const request = () => TestBed.inject(HttpTestingController).expectOne('/api/v1/ready');
  return { fixture, request, button: fixture.nativeElement.querySelector('button') as HTMLButtonElement };
}

afterEach(() => TestBed.inject(HttpTestingController).verify());

it('waits for database confirmation before showing ready', () => {
  const { fixture, request, button } = setup();
  expect(button.disabled).toBe(true);
  request().flush({ ready: true });
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('System connected');
});

it('recovers from an unavailable service on retry', () => {
  const { fixture, request, button } = setup();
  request().flush({}, { status: 503, statusText: 'Unavailable' });
  fixture.detectChanges();
  expect(fixture.nativeElement.textContent).toContain('Connection unavailable');
  button.click();
  request().flush({ ready: true });
  expect(fixture.componentInstance.status()).toBe('ready');
});
