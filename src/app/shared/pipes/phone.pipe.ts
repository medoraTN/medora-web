import { Pipe, PipeTransform } from '@angular/core';
@Pipe({ name: 'phone', standalone: true })
export class PhonePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return (value ?? '').replace(/(\d{2})(?=\d)/g, '$1 ').trim();
  }
}
