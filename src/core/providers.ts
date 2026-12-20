import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { feedbackInterceptor } from '../feedback/feedback.interceptor';
import { apiInterceptor } from './api';
import { expiryInterceptor } from './session';

export const provideApi = () =>
  provideHttpClient(withInterceptors([apiInterceptor, expiryInterceptor, feedbackInterceptor]));
