import { Pipe, PipeTransform } from '@angular/core';
import { money } from '../utils/stay';
@Pipe({ name: 'inr' })
export class MoneyPipe implements PipeTransform {
  transform(paise: number) {
    return money(paise);
  }
}
