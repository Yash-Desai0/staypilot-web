import { feedbackInterceptor } from './feedback/feedback.interceptor';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { App } from './app';

bootstrapApplication(App, {
  providers: [provideHttpClient(withInterceptors([feedbackInterceptor]))],
}).catch(console.error);
