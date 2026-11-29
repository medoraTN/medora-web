import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Auth } from '../../../../core/services/auth';
import {
  CreatePatientPayload,
  PATIENT_SEX_LABELS,
  PATIENT_STATUS_LABELS,
  PATIENT_STATUSES,
  Patient,
  PatientPagination,
  PatientSex,
  PatientStatus,
} from '../../../../core/models/patient';
import { PatientApi } from '../../../../core/services/patient-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-patient-list',
  styleUrl: './patient-list.css',
  templateUrl: './patient-list.html',
})
export class PatientList {
  private readonly patientApi = inject(PatientApi);
  private readonly auth = inject(Auth);
  private readonly destroyRef = inject(DestroyRef);
  private requestNumber = 0;

  readonly canCreate = computed(() =>
    ['ADMIN', 'ADMIN_STAFF'].includes(this.auth.user()?.role ?? ''),
  );
  readonly patients = signal<Patient[]>([]);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly showCreateForm = signal(false);
  readonly statuses = PATIENT_STATUSES;
  readonly statusLabels = PATIENT_STATUS_LABELS;
  readonly sexLabels = PATIENT_SEX_LABELS;
  readonly sexes: PatientSex[] = ['FEMALE', 'MALE', 'OTHER', 'UNKNOWN'];
  readonly pagination = signal<PatientPagination>({
    page: 1,
    pageSize: 20,
    total: 0,
    totalPages: 0,
  });

  searchTerm = '';
  selectedStatus: PatientStatus | '' = '';
  form: CreatePatientPayload = this.emptyForm();

  constructor() {
    this.loadPatients();
  }

  loadPatients(page = 1): void {
    const requestNumber = ++this.requestNumber;
    const search = this.searchTerm.trim();
    this.isLoading.set(true);
    this.errorMessage.set('');

    this.patientApi
      .list({
        page,
        pageSize: this.pagination().pageSize,
        ...(search ? { search } : {}),
        ...(this.selectedStatus ? { status: this.selectedStatus } : {}),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestNumber !== this.requestNumber) return;
          this.patients.set(response.items);
          this.pagination.set(response.pagination);
          this.isLoading.set(false);
        },
        error: () => {
          if (requestNumber !== this.requestNumber) return;
          this.errorMessage.set('Impossible de charger les patients. Réessayez dans un instant.');
          this.isLoading.set(false);
        },
      });
  }

  applyFilters(): void {
    this.loadPatients(1);
  }

  clearFilters(): void {
    this.searchTerm = '';
    this.selectedStatus = '';
    this.loadPatients(1);
  }

  statusLabel(status: PatientStatus): string {
    return PATIENT_STATUS_LABELS[status];
  }

  openCreateForm(): void {
    if (!this.canCreate()) return;
    this.form = this.emptyForm();
    this.showCreateForm.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  closeCreateForm(): void {
    this.showCreateForm.set(false);
  }

  createPatient(): void {
    if (!this.canCreate() || this.isSaving()) return;
    const payload: CreatePatientPayload = {
      recordNumber: this.form.recordNumber.trim(),
      firstName: this.form.firstName.trim(),
      lastName: this.form.lastName.trim(),
      dateOfBirth: this.form.dateOfBirth,
      sex: this.form.sex ?? 'UNKNOWN',
      phone: this.form.phone.trim(),
      address: this.form.address?.trim() || null,
      arrivalReason: this.form.arrivalReason.trim(),
      urgencyLevel: Number(this.form.urgencyLevel),
      internalNotes: this.form.internalNotes?.trim() || null,
    };

    if (
      !payload.recordNumber ||
      !payload.firstName ||
      !payload.lastName ||
      !payload.dateOfBirth ||
      !payload.phone ||
      !payload.arrivalReason ||
      !Number.isInteger(payload.urgencyLevel) ||
      payload.urgencyLevel < 1
    ) {
      this.errorMessage.set('Vérifiez les champs obligatoires du patient.');
      return;
    }

    this.isSaving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.patientApi.create(payload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.showCreateForm.set(false);
        this.successMessage.set('Patient créé.');
        this.loadPatients(1);
      },
      error: (err: HttpErrorResponse) => {
        this.isSaving.set(false);
        this.errorMessage.set(
          err.error?.error?.message ?? 'Impossible de créer le patient.',
        );
      },
    });
  }

  private emptyForm(): CreatePatientPayload {
    return {
      recordNumber: '',
      firstName: '',
      lastName: '',
      dateOfBirth: '',
      sex: 'UNKNOWN',
      phone: '',
      address: '',
      arrivalReason: '',
      urgencyLevel: 3,
      internalNotes: '',
    };
  }
}
