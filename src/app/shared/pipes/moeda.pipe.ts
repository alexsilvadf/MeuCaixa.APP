import { Pipe, PipeTransform } from '@angular/core';
import { formatCurrencyBr } from '../utils/format';

@Pipe({ name: 'moeda' })
export class MoedaPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return formatCurrencyBr(value);
  }
}
