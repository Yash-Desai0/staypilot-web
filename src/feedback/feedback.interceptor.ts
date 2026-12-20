import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { inject } from '@angular/core';
import { tap } from 'rxjs';
import { ToastService } from './toast.service';

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
  code?: string;
  fieldErrors?: Record<string, string>;
}
export const SILENT_REQUEST = new HttpContextToken(() => false);
function message(body: unknown) {
  if (!body || typeof body !== 'object') return '';
  const fields = body as Record<string, unknown>;
  for (const value of [fields['message'], fields['detail']]) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}
function fallback(status: number, session: boolean) {
  switch (status) {
    case 0:
      return 'Cannot reach the hotel service. Try again.';
    case 401:
      return session ? 'Incorrect username or password.' : 'Session expired. Sign in again.';
    case 403:
      return 'You do not have permission for this action.';
    case 409:
      return 'The record changed. Refresh and try again.';
    case 422:
      return 'Check the entered details and try again.';
    default:
      return 'The request failed. Please try again.';
  }
}
export const feedbackInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith('/api/') || request.context.get(SILENT_REQUEST)) return next(request);
  const toast = inject(ToastService),
    scope = toast.scope;
  const path = request.url.split('?')[0];
  const read = ['GET', 'HEAD', 'OPTIONS'].includes(request.method);
  return next(request).pipe(
    tap({
      next: (event) => {
        if (!(event instanceof HttpResponse) || scope !== toast.scope) return;
        const body = event.body as Partial<ApiResponse<unknown>> | null;
        if (body?.success === false)
          toast.show('error', message(body) || 'The request failed. Please try again.');
        else if (!read) {
          const text = message(body);
          if (text) toast.show('success', text);
        }
      },
      error: (err: unknown) => {
        if (scope !== toast.scope || !(err instanceof HttpErrorResponse)) return;
        if (path === '/api/v1/me' && err.status === 401) return;
        toast.show(
          'error',
          message(err.error) ||
            fallback(err.status, path === '/api/v1/session' && request.method === 'POST'),
        );
      },
    }),
  );
};
