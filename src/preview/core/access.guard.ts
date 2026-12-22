import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { HotelStore } from './hotel.store';
import { previewQuery } from './preview-mode';
export const deskAccess: CanActivateFn = () =>
  !inject(HotelStore).cleaner || inject(Router).parseUrl('/housekeeping' + previewQuery);
