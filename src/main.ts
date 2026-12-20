import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withHashLocation } from '@angular/router';
import { App } from './app';
import { routes } from './access/routes';
import { provideApi } from './core/providers';

bootstrapApplication(App, {
  providers: [provideRouter(routes, withHashLocation()), provideApi()],
}).catch(console.error);
