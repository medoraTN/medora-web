import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Patient } from '../../../../core/models/patient';
import {
  EXAM_BUCKETS,
  EXAM_BUCKET_LABELS,
  EXAM_PRIORITY_LABELS,
  EXAM_STATUS_LABELS,
  EXAM_TYPE_LABELS,
  ExamListBucket,
  ExamPriority,
  ExamRequest,
  ExamStatus,
  ExamType,
} from '../../../../core/models/exam-request';
import { PatientApi } from '../../../../core/services/patient-api';
import { ExamApi } from '../../../../core/services/exam-api';
import { Auth } from '../../../../core/services/auth';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-exam-list',
  styleUrl: './exam-list.css',
  templateUrl: './exam-list.html',
})
export class ExamList {
  private readonly patientApi = inject(PatientApi);
  private readonly examApi = inject(ExamApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(Auth);
  private requestNumber = 0;

  readonly canManage = computed(() =>
    ['ADMIN', 'ADMIN_STAFF', 'MEDICAL'].includes(this.auth.user()?.role ?? ''),
  );
  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');
  readonly exams = signal<ExamRequest[]>([]);
  readonly patients = signal<Patient[]>([]);
  readonly buckets = EXAM_BUCKETS;
  readonly bucketLabels = EXAM_BUCKET_LABELS;
  readonly isLoading = signal(true);
  readonly cancellingId = signal('');
  readonly resultExamId = signal('');
  readonly isSavingResult = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  selectedBucket: ExamListBucket = 'today';
  selectedPatientId = '';
  resultNote = '';
  resultLink = '';

  constructor() {
    this.loadExams();
  }

  loadExams(): void {
    const requestNumber = ++this.requestNumber;
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const examsRequest = this.selectedPatientId
      ? this.examApi.listByPatient(this.selectedPatientId)
      : this.examApi.list({ bucket: this.selectedBucket });

    forkJoin({
      exams: examsRequest,
      patients: this.patientApi.list({ page: 1, pageSize: 100 }),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ exams, patients }) => {
          if (requestNumber !== this.requestNumber) return;
          this.exams.set(exams.items);
          this.patients.set(patients.items);
          this.isLoading.set(false);
        },
        error: () => {
          if (requestNumber !== this.requestNumber) return;
          this.errorMessage.set('Impossible de charger les examens. Réessayez dans un instant.');
          this.isLoading.set(false);
        },
      });
  }

  selectBucket(bucket: ExamListBucket): void {
    this.selectedBucket = bucket;
    this.selectedPatientId = '';
    this.loadExams();
  }

  typeLabel(type: ExamType): string {
    return EXAM_TYPE_LABELS[type];
  }

  priorityLabel(priority: ExamPriority): string {
    return EXAM_PRIORITY_LABELS[priority];
  }

  statusLabel(status: ExamStatus): string {
    return EXAM_STATUS_LABELS[status];
  }

  patientName(patientId: string): string {
    const patient = this.patients().find((item) => item.id === patientId);
    return patient ? `${patient.firstName} ${patient.lastName}` : 'Patient indisponible';
  }

  canEdit(exam: ExamRequest): boolean {
    return (
      this.canManage() &&
      exam.status !== 'RESULT_AVAILABLE' &&
      exam.status !== 'CANCELLED'
    );
  }

  canMarkResult(exam: ExamRequest): boolean {
    return this.canEdit(exam);
  }

  openResultForm(exam: ExamRequest): void {
    if (!this.canMarkResult(exam)) return;
    this.resultExamId.set(exam.id);
    this.resultNote = exam.resultNote ?? '';
    this.resultLink = exam.resultLink ?? '';
    this.errorMessage.set('');
    this.successMessage.set('');
  }

  cancelResultForm(): void {
    this.resultExamId.set('');
    this.resultNote = '';
    this.resultLink = '';
  }

  saveResult(): void {
    const id = this.resultExamId();
    if (!id || this.isSavingResult()) return;
    if (!this.resultNote.trim() && !this.resultLink.trim()) {
      this.errorMessage.set('Ajoutez une note ou un lien vers le résultat.');
      return;
    }
    this.isSavingResult.set(true);
    this.errorMessage.set('');
    this.examApi
      .markResult(id, {
        resultNote: this.resultNote.trim() || null,
        resultLink: this.resultLink.trim() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSavingResult.set(false);
          this.cancelResultForm();
          this.loadExams();
          this.successMessage.set('Le résultat a été marqué comme disponible.');
        },
        error: () => {
          this.isSavingResult.set(false);
          this.errorMessage.set('Impossible d’enregistrer le résultat. Réessayez.');
        },
      });
  }

  cancelExam(exam: ExamRequest): void {
    if (!this.canEdit(exam) || this.cancellingId()) return;
    const confirmed = globalThis.confirm(
      `Annuler la demande d’examen « ${exam.description} » pour ${this.patientName(exam.patientId)} ?`,
    );
    if (!confirmed) return;

    this.errorMessage.set('');
    this.successMessage.set('');
    this.cancellingId.set(exam.id);
    this.examApi
      .cancel(exam.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.cancellingId.set('');
          this.loadExams();
          this.successMessage.set('La demande d’examen a été annulée.');
        },
        error: () => {
          this.cancellingId.set('');
          this.errorMessage.set('Impossible d’annuler cette demande. Réessayez.');
        },
      });
  }

  createExam(): void {
    void this.router.navigate(['/exams/new']);
  }
}
