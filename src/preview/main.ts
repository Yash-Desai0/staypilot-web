import { feedbackInterceptor } from '../feedback/feedback.interceptor';
import { ConfirmationService } from 'primeng/api';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withHashLocation } from '@angular/router';
import { hostedDemo } from './core/preview-mode';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { providePrimeNG } from 'primeng/config';
import { Shell } from './layout/shell';
import { routes } from './core/routes';
import { previewOnly } from './core/preview.interceptor';

bootstrapApplication(Shell, {
  providers: [
    ConfirmationService,
    hostedDemo ? provideRouter(routes, withHashLocation()) : provideRouter(routes),
    providePrimeNG({ unstyled: true }),
    provideHttpClient(withInterceptors([feedbackInterceptor, previewOnly])),
  ],
}).catch(console.error);
