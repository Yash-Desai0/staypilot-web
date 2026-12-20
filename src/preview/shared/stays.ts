import { Clamp } from '../../shared/clamp';
import { Component, inject } from '@angular/core';

import { input } from '@angular/core';
import { DatePipe } from '@angular/common';
import { StayActions } from './stay-actions';
import { Stay } from '../models/hotel';
@Component({
  selector: 'sp-stays',
  imports: [Clamp, DatePipe, StayActions],
  templateUrl: './stays.html',
})
export class Stays {
  readonly items = input.required<Stay[]>();
}
