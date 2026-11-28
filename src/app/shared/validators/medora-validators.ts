import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
export class MedoraValidators {
  static phone(minDigits = 6): ValidatorFn {
    return (c: AbstractControl): ValidationErrors | null => {
      const v = String(c.value ?? '').trim();
      if (!v) return null;
      if (!/^[+\d ().-]+$/.test(v)) return { phoneFormat: true };
      return (v.match(/\d/g)?.length ?? 0) >= minDigits
        ? null
        : { phoneDigits: { min: minDigits } };
    };
  }
  static notFutureDate(): ValidatorFn {
    return (c: AbstractControl): ValidationErrors | null => {
      if (!c.value) return null;
      const d = new Date(c.value + 'T00:00:00');
      const t = new Date();
      t.setHours(0, 0, 0, 0);
      return !Number.isNaN(d.getTime()) && d <= t ? null : { futureDate: true };
    };
  }
  static trimmedRequired(): ValidatorFn {
    return (c: AbstractControl): ValidationErrors | null =>
      String(c.value ?? '').trim() ? null : { required: true };
  }
}
