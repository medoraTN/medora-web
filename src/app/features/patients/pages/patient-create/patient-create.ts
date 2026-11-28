import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { PatientSex } from '../../../../core/models/patient';
import { Auth } from '../../../../core/services/auth';
import { PatientApi } from '../../../../core/services/patient-api';
import { MedoraValidators } from '../../../../shared/validators/medora-validators';

@Component({
  selector: 'app-patient-create',
  imports: [FormsModule, RouterLink],
  styleUrl: './patient-create.css',
  templateUrl: './patient-create.html',
})
export class PatientCreate {
  private readonly api = inject(PatientApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(Auth);

  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly sexOptions: PatientSex[] = ['UNKNOWN', 'FEMALE', 'MALE', 'OTHER'];
  readonly maxDate = this.localDate(new Date());
  private readonly phoneValidator = MedoraValidators.phone();
  private readonly birthDateValidator = MedoraValidators.notFutureDate();

  recordNumber = '';
  firstName = '';
  lastName = '';
  dateOfBirth = '';
  sex: PatientSex = 'UNKNOWN';
  phone = '';
  address = '';
  arrivalReason = '';
  urgencyLevel = 3;
  internalNotes = '';

  save(): void {
    const phoneControl = new FormControl(this.phone, this.phoneValidator);
    const birthDateControl = new FormControl(this.dateOfBirth, this.birthDateValidator);
    const missingRequiredField =
      !this.recordNumber.trim() ||
      !this.firstName.trim() ||
      !this.lastName.trim() ||
      !this.dateOfBirth ||
      !this.arrivalReason.trim();

    if (missingRequiredField || phoneControl.invalid || birthDateControl.invalid) {
      this.errorMessage.set(
        'Vérifiez les champs obligatoires, le téléphone et la date de naissance.',
      );
      return;
    }
    if (!['ADMIN', 'ADMIN_STAFF'].includes(this.auth.user()?.role ?? '')) {
      this.errorMessage.set('Votre rôle ne permet pas de créer un patient.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.api
      .create({
        recordNumber: this.recordNumber.trim(),
        firstName: this.firstName.trim(),
        lastName: this.lastName.trim(),
        dateOfBirth: this.dateOfBirth,
        sex: this.sex,
        phone: this.phone.trim(),
        address: this.address.trim() || null,
        arrivalReason: this.arrivalReason.trim(),
        urgencyLevel: Number(this.urgencyLevel),
        internalNotes: this.internalNotes.trim() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ patient }) => {
          this.isSaving.set(false);
          void this.router.navigate(['/patients', patient.id]);
        },
        error: (error: HttpErrorResponse) => {
          this.isSaving.set(false);
          this.errorMessage.set(
            error.status === 409
              ? 'Ce numéro de dossier ou ce téléphone est déjà utilisé.'
              : 'Impossible de créer le dossier. Vérifiez les informations et réessayez.',
          );
        },
      });
  }

  private localDate(date: Date): string {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
  }
}
