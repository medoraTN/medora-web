import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Patient } from '../../../../core/models/patient';
import {
  EXAM_PRIORITIES,
  EXAM_PRIORITY_LABELS,
  EXAM_STATUSES,
  EXAM_STATUS_LABELS,
  EXAM_TYPES,
  EXAM_TYPE_LABELS,
  ExamPriority,
  ExamRequest,
  ExamStatus,
  ExamType,
} from '../../../../core/models/exam-request';
import { PatientApi } from '../../../../core/services/patient-api';
import { ExamApi } from '../../../../core/services/exam-api';
import { Auth } from '../../../../core/services/auth';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'app-exam-form',
  styleUrl: './exam-form.css',
  templateUrl: './exam-form.html',
})
export class ExamForm {
  private readonly patientApi = inject(PatientApi);
  private readonly examApi = inject(ExamApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(Auth);

  readonly patients = signal<Patient[]>([]);
  readonly types = EXAM_TYPES;
  readonly typeLabels = EXAM_TYPE_LABELS;
  readonly priorities = EXAM_PRIORITIES;
  readonly priorityLabels = EXAM_PRIORITY_LABELS;
  readonly statuses = EXAM_STATUSES.filter((status) => status !== 'CANCELLED');
  readonly statusLabels = EXAM_STATUS_LABELS;
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly isEditing = signal(false);
  readonly errorMessage = signal('');
  readonly patientError = signal('');

  patientId = '';
  type: ExamType = 'BIOLOGY';
  description = '';
  priority: ExamPriority = 'ROUTINE';
  status: ExamStatus = 'REQUESTED';
  scheduledDate = '';
  scheduledTime = '';
  private examId = '';

  constructor() {
    this.loadPatients();
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.examId = id;
      this.isEditing.set(true);
      this.loadExam(id);
    } else {
      this.isLoading.set(false);
    }
  }

  save(): void {
    this.errorMessage.set('');
    if (!['ADMIN', 'ADMIN_STAFF', 'MEDICAL'].includes(this.auth.user()?.role ?? '')) {
      this.errorMessage.set('Votre rôle ne permet pas de gérer les examens.');
      return;
    }
    if (!this.isValid()) {
      this.errorMessage.set('Vérifiez le patient, le type et la description.');
      return;
    }

    const scheduledAt =
      this.scheduledDate && this.scheduledTime
        ? new Date(`${this.scheduledDate}T${this.scheduledTime}`).toISOString()
        : null;

    this.isSaving.set(true);
    if (this.isEditing()) {
      this.examApi
        .update(this.examId, {
          type: this.type,
          description: this.description.trim(),
          priority: this.priority,
          status: this.status,
          scheduledAt,
        })
        .pipe(takeUntilDestroyed(this.destroyRef))
        .subscribe({
          next: () => {
            this.isSaving.set(false);
            void this.router.navigate(['/exams']);
          },
          error: (error: unknown) => {
            this.isSaving.set(false);
            this.errorMessage.set(this.validationMessage(error));
          },
        });
      return;
    }

    this.examApi
      .create({
        patientId: this.patientId,
        type: this.type,
        description: this.description.trim(),
        priority: this.priority,
        scheduledAt,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isSaving.set(false);
          void this.router.navigate(['/exams']);
        },
        error: (error: unknown) => {
          this.isSaving.set(false);
          this.errorMessage.set(this.validationMessage(error));
        },
      });
  }

  private loadPatients(): void {
    this.patientApi
      .list({ page: 1, pageSize: 100 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items }) => {
          this.patients.set(items);
          this.patientError.set('');
        },
        error: () => this.patientError.set('Impossible de charger les patients. Réessayez.'),
      });
  }

  private loadExam(id: string): void {
    this.examApi
      .list()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items }) => {
          const exam = items.find((item) => item.id === id);
          if (!exam) {
            this.errorMessage.set('Cette demande d’examen est introuvable.');
            this.isLoading.set(false);
            return;
          }
          this.fillForm(exam);
          this.isLoading.set(false);
        },
        error: () => {
          this.errorMessage.set('Impossible de charger cette demande. Réessayez.');
          this.isLoading.set(false);
        },
      });
  }

  private fillForm(exam: ExamRequest): void {
    this.patientId = exam.patientId;
    this.type = exam.type;
    this.description = exam.description;
    this.priority = exam.priority;
    this.status = exam.status;
    if (exam.scheduledAt) {
      const scheduled = new Date(exam.scheduledAt);
      this.scheduledDate = this.localDate(scheduled);
      this.scheduledTime = `${String(scheduled.getHours()).padStart(2, '0')}:${String(scheduled.getMinutes()).padStart(2, '0')}`;
    }
  }

  private localDate(value: Date): string {
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }

  private isValid(): boolean {
    if (!this.description.trim() || (!this.isEditing() && !this.patientId)) return false;
    if (this.scheduledDate && this.scheduledTime) {
      const scheduled = new Date(`${this.scheduledDate}T${this.scheduledTime}`);
      return !Number.isNaN(scheduled.getTime());
    }
    return !(this.scheduledDate || this.scheduledTime);
  }

  private validationMessage(error: unknown): string {
    const apiMessage = (error as { error?: { error?: { message?: string }; message?: string } })
      ?.error?.error?.message;
    return apiMessage || 'La demande d’examen n’a pas pu être enregistrée. Vérifiez les informations.';
  }
}
