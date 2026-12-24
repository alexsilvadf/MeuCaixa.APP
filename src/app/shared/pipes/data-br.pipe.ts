import { Pipe, PipeTransform } from '@angular/core';
import { formatDateBr, formatDateTimeBr } from '../utils/format';

@Pipe({ name: 'dataBr' })
export class DataBrPipe implements PipeTransform {
  transform(value: string | Date | null | undefined, withTime = false): string {
    if (!value) {
      return '';
    }
    if (withTime && typeof value === 'string' && value.includes('T')) {
      return formatDateTimeBr(value);
    }
    return formatDateBr(value);
  }
}
