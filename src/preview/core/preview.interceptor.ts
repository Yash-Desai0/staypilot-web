import { HttpInterceptorFn } from '@angular/common/http';
import { throwError } from 'rxjs';
export const previewOnly: HttpInterceptorFn = () =>
  throwError(() => new Error('HTTP is disabled in the synthetic preview.'));
