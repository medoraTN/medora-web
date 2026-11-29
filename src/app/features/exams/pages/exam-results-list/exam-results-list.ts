import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Patient } from '../../../../core/models/patient';
import {
  EXAM_STATUSES,
  EXAM_STATUS_LABELS,
  EXAM_TYPES,
  EXAM_TYPE_LABELS,
  ExamRequest,
  ExamStatus,
  ExamType,
} from '../../../../core/models/exam-request';
import { PatientApi } from '../../../../core/services/patient-api';
import { ExamApi } from '../../../../core/services/exam-api';
import { Auth } from '../../../../core/services/auth';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-exam-results-list',
  styleUrl: './exam-results-list.css',
  templateUrl: './exam-results-list.html',
})
export class ExamResultsList {
  private readonly patientApi = inject(PatientApi);
  private readonly examApi = inject(ExamApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(Auth);
  private requestNumber = 0;

  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');
  readonly exams = signal<ExamRequest[]>([]);
  readonly patients = signal<Patient[]>([]);
  readonly types = EXAM_TYPES;
  readonly typeLabels = EXAM_TYPE_LABELS;
  readonly statuses = EXAM_STATUSES;
  readonly statusLabels = EXAM_STATUS_LABELS;
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');

  /** When false, only exams with available results (API bucket). */
  showAllExams = false;
  selectedPatientId = '';
  selectedType: ExamType | '' = '';
  selectedStatus: ExamStatus | '' = '';
  selectedDate = '';

  constructor() {
    this.loadExams();
  }

  loadExams(): void {
    const requestNumber = ++this.requestNumber;
    this.isLoading.set(true);
    this.errorMessage.set('');

    const query: Parameters<ExamApi['list']>[0] = {};
    if (this.selectedPatientId) query.patientId = this.selectedPatientId;
    if (this.selectedType) query.type = this.selectedType;
    if (this.selectedDate) query.date = this.selectedDate;
    if (this.showAllExams) {
      if (this.selectedStatus) query.status = this.selectedStatus;
    } else {
      query.bucket = 'available';
    }

    forkJoin({
      exams: this.examApi.list(query),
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
          this.errorMessage.set('Impossible de charger les résultats. Réessayez dans un instant.');
          this.isLoading.set(false);
        },
      });
  }

  toggleShowAll(): void {
    if (!this.showAllExams) this.selectedStatus = '';
    this.loadExams();
  }

  typeLabel(type: ExamType): string {
    return EXAM_TYPE_LABELS[type];
  }

  statusLabel(status: ExamStatus): string {
    return EXAM_STATUS_LABELS[status];
  }

  patientName(patientId: string): string {
    const patient = this.patients().find((item) => item.id === patientId);
    return patient ? `${patient.firstName} ${patient.lastName}` : 'Patient indisponible';
  }

  hasResultContent(exam: ExamRequest): boolean {
    return Boolean(exam.resultNote?.trim() || exam.resultLink?.trim());
  }
}