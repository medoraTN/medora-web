import { Pipe, PipeTransform } from '@angular/core';
@Pipe({ name: 'titleCase', standalone: true })
export class TitleCasePipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    return (value ?? '')
      .trim()
      .toLocaleLowerCase()
      .replace(/\b\p{L}/gu, (x) => x.toLocaleUpperCase());
  }
}
