import { HttpClient, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { switchMap } from 'rxjs';
import { ToastService } from '../feedback/toast.service';

export const API = '/api/v1';
export const hotelApi = (id: string) => API + '/hotels/' + encodeURIComponent(id);

// Keep Spring's cookie session same-origin. A failed token fetch must stop the write.
export const apiInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(API + '/')) return next(req);
  const request = req.clone({ timeout: req.timeout ?? 8000 });
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next(request);
  const toast = inject(ToastService);
  return inject(HttpClient)
    .get<{ token: string }>(API + '/csrf', { timeout: 6000 })
    .pipe(
      switchMap((response) => {
        if (typeof response?.token !== 'string' || !response.token.trim()) {
          toast.show('error', 'Could not verify the session. Refresh and try again.');
          throw new Error('Missing CSRF token');
        }
        return next(request.clone({ setHeaders: { 'X-CSRF-TOKEN': response.token } }));
      }),
    );
};
