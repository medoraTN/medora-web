import { HttpErrorResponse } from '@angular/common/http';
import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  PATIENT_SEX_LABELS,
  PATIENT_STATUS_LABELS,
  PATIENT_STATUS_TRANSITIONS,
  Patient,
  PatientSex,
  PatientStatus,
} from '../../../../core/models/patient';
import { Auth } from '../../../../core/services/auth';
import { MedicalRecord } from '../../../../core/models/medical-record';
import { MedicalApi } from '../../../../core/services/medical-api';
import { PatientApi } from '../../../../core/services/patient-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-patient-detail',
  styleUrl: './patient-detail.css',
  templateUrl: './patient-detail.html',
})
export class PatientDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly patientApi = inject(PatientApi);
  private readonly medicalApi = inject(MedicalApi);
  private readonly auth = inject(Auth);
  private readonly destroyRef = inject(DestroyRef);
  private requestNumber = 0;
  private medicalRequestNumber = 0;

  readonly user = this.auth.user;
  readonly canReadMedicalRecord = computed(() =>
    ['ADMIN', 'MEDICAL', 'SUPERVISOR'].includes(this.auth.user()?.role ?? ''),
  );
  readonly canWriteMedicalRecord = computed(() =>
    ['ADMIN', 'MEDICAL'].includes(this.auth.user()?.role ?? ''),
  );
  readonly patient = signal<Patient | null>(null);
  readonly isLoading = signal(true);
  readonly isSavingStatus = signal(false);
  readonly errorMessage = signal('');
  readonly isNotFound = signal(false);
  readonly selectedStatus = signal<PatientStatus | ''>('');
  readonly canRefresh = signal(false);
  readonly medicalRecord = signal<MedicalRecord | null>(null);
  readonly isLoadingMedicalRecord = signal(false);
  readonly isSavingMedicalRecord = signal(false);
  readonly isAddingNote = signal(false);
  readonly medicalRecordError = signal('');
  readonly sortedNotes = computed(() => {
    const notes = this.medicalRecord()?.notes ?? [];
    return [...notes].sort(
      (left, right) => new Date(left.createdAt).getTime() - new Date(right.createdAt).getTime(),
    );
  });
  readonly statusOptions = computed(() => {
    const current = this.patient()?.status;
    const role = this.auth.user()?.role;
    if (!current || (role !== 'ADMIN' && role !== 'MEDICAL')) return [];
    return PATIENT_STATUS_TRANSITIONS[current];
  });

  private patientId = '';

  ficheAdmissionReason = '';
  ficheAllergies = '';
  ficheEssentialHistory = '';
  ficheDiagnosis = '';
  newNoteContent = '';

  constructor() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.patientId = params.get('id') ?? '';
      this.loadPatient();
    });
  }

  loadPatient(): void {
    if (!this.patientId) {
      this.isLoading.set(false);
      this.isNotFound.set(true);
      return;
    }

    const requestNumber = ++this.requestNumber;
    this.isLoading.set(true);
    this.isNotFound.set(false);
    this.errorMessage.set('');
    this.canRefresh.set(false);
    this.medicalRecord.set(null);
    this.medicalRecordError.set('');
    this.isLoadingMedicalRecord.set(false);

    this.patientApi
      .getById(this.patientId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestNumber !== this.requestNumber) return;
          this.patient.set(response.patient);
          this.selectedStatus.set('');
          this.isLoading.set(false);
          if (this.canReadMedicalRecord()) this.loadMedicalRecord();
        },
        error: (error: HttpErrorResponse) => {
          if (requestNumber !== this.requestNumber) return;
          this.isLoading.set(false);
          if (error.status === 404) this.isNotFound.set(true);
          else
            this.errorMessage.set('Impossible de charger ce dossier. Réessayez dans un instant.');
        },
      });
  }

  loadMedicalRecord(): void {
    if (!this.patientId || !this.canReadMedicalRecord()) return;

    const requestNumber = ++this.medicalRequestNumber;
    this.isLoadingMedicalRecord.set(true);
    this.medicalRecordError.set('');

    this.medicalApi
      .get(this.patientId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          if (requestNumber !== this.medicalRequestNumber) return;
          this.medicalRecord.set(response.medicalRecord);
          this.syncFicheForm(response.medicalRecord);
          this.isLoadingMedicalRecord.set(false);
        },
        error: (error: HttpErrorResponse) => {
          if (requestNumber !== this.medicalRequestNumber) return;
          this.isLoadingMedicalRecord.set(false);
          if (error.status === 403) {
            this.medicalRecordError.set(
              'Votre rôle ne permet pas de consulter le dossier médical.',
            );
          } else {
            this.medicalRecordError.set(
              'Impossible de charger le dossier médical. Réessayez dans un instant.',
            );
          }
        },
      });
  }

  saveMedicalRecord(): void {
    if (!this.canWriteMedicalRecord() || this.isSavingMedicalRecord() || !this.medicalRecord())
      return;

    this.isSavingMedicalRecord.set(true);
    this.medicalRecordError.set('');
    this.medicalApi
      .update(this.patientId, {
        admissionReason: this.ficheAdmissionReason.trim() || null,
        allergies: this.ficheAllergies.trim() || null,
        essentialHistory: this.ficheEssentialHistory.trim() || null,
        diagnosis: this.ficheDiagnosis.trim() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.medicalRecord.set(response.medicalRecord);
          this.syncFicheForm(response.medicalRecord);
          this.isSavingMedicalRecord.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.isSavingMedicalRecord.set(false);
          if (error.status === 403) {
            this.medicalRecordError.set(
              'Votre rôle ne permet pas de modifier le dossier médical.',
            );
          } else {
            this.medicalRecordError.set(
              'Le dossier médical n’a pas pu être enregistré. Réessayez dans un instant.',
            );
          }
        },
      });
  }

  addClinicalNote(): void {
    const content = this.newNoteContent.trim();
    if (!this.canWriteMedicalRecord() || this.isAddingNote() || !content || !this.medicalRecord())
      return;

    this.isAddingNote.set(true);
    this.medicalRecordError.set('');
    this.medicalApi
      .addNote(this.patientId, { content })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          const record = this.medicalRecord();
          if (record) {
            this.medicalRecord.set({ ...record, notes: [...record.notes, response.note] });
          }
          this.newNoteContent = '';
          this.isAddingNote.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.isAddingNote.set(false);
          if (error.status === 403) {
            this.medicalRecordError.set('Votre rôle ne permet pas d’ajouter une note clinique.');
          } else {
            this.medicalRecordError.set(
              'La note clinique n’a pas pu être ajoutée. Réessayez dans un instant.',
            );
          }
        },
      });
  }

  private syncFicheForm(record: MedicalRecord): void {
    this.ficheAdmissionReason = record.admissionReason ?? '';
    this.ficheAllergies = record.allergies ?? '';
    this.ficheEssentialHistory = record.essentialHistory ?? '';
    this.ficheDiagnosis = record.diagnosis ?? '';
  }

  displayValue(value: string | null): string {
    return value?.trim() ? value : 'Non renseigné';
  }

  updateStatus(): void {
    const status = this.selectedStatus();
    if (!status || this.isSavingStatus() || !this.patient()) return;

    this.isSavingStatus.set(true);
    this.errorMessage.set('');
    this.patientApi
      .updateStatus(this.patientId, status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.patient.set(response.patient);
          this.selectedStatus.set('');
          this.isSavingStatus.set(false);
        },
        error: (error: HttpErrorResponse) => {
          this.isSavingStatus.set(false);
          if (error.status === 409) {
            this.canRefresh.set(true);
            this.errorMessage.set(
              'Ce changement de statut n’est plus disponible. Actualisez le dossier et réessayez.',
            );
          } else if (error.status === 403) {
            this.errorMessage.set('Votre rôle ne permet pas de modifier le statut du patient.');
          } else {
            this.errorMessage.set('Le statut n’a pas pu être modifié. Réessayez dans un instant.');
          }
        },
      });
  }

  statusLabel(status: PatientStatus): string {
    return PATIENT_STATUS_LABELS[status];
  }

  sexLabel(sex: PatientSex): string {
    return PATIENT_SEX_LABELS[sex];
  }

  logout(): void {
    this.auth.logout();
    void this.router.navigate(['/login']);
  }
}
