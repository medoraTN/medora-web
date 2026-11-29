import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map, switchMap } from 'rxjs';
import { Patient } from '../../../../core/models/patient';
import {
  EXAM_PRIORITY_LABELS,
  EXAM_STATUS_LABELS,
  EXAM_TYPE_LABELS,
  ExamPriority,
  ExamRequestDetail,
  ExamResultComment,
  ExamStatus,
  ExamType,
} from '../../../../core/models/exam-request';
import { PatientApi } from '../../../../core/services/patient-api';
import { ExamApi } from '../../../../core/services/exam-api';
import { Auth } from '../../../../core/services/auth';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-exam-detail',
  styleUrl: './exam-detail.css',
  templateUrl: './exam-detail.html',
})
export class ExamDetail {
  private readonly examApi = inject(ExamApi);
  private readonly patientApi = inject(PatientApi);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(Auth);

  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');
  readonly canComment = computed(() =>
    ['ADMIN', 'MEDICAL', 'SUPERVISOR'].includes(this.auth.user()?.role ?? ''),
  );
  readonly exam = signal<ExamRequestDetail | null>(null);
  readonly patient = signal<Patient | null>(null);
  readonly isLoading = signal(true);
  readonly isSavingComment = signal(false);
  readonly errorMessage = signal('');
  readonly commentError = signal('');
  readonly commentSuccess = signal('');

  commentContent = '';
  private examId = '';

  constructor() {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.errorMessage.set('Identifiant d’examen manquant.');
      this.isLoading.set(false);
      return;
    }
    this.examId = id;
    this.loadDetail();
  }

  loadDetail(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.examApi
      .getById(this.examId)
      .pipe(
        switchMap(({ examRequest }) =>
          this.patientApi
            .getById(examRequest.patientId)
            .pipe(map(({ patient }) => ({ examRequest, patient }))),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ examRequest, patient }) => {
          this.exam.set(examRequest);
          this.patient.set(patient);
          this.isLoading.set(false);
        },
        error: () => {
          this.errorMessage.set('Impossible de charger cet examen. Réessayez.');
          this.isLoading.set(false);
        },
      });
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

  patientName(): string {
    const p = this.patient();
    return p ? `${p.firstName} ${p.lastName}` : 'Patient indisponible';
  }

  authorName(comment: ExamResultComment): string {
    return `${comment.author.firstName} ${comment.author.lastName}`;
  }

  submitComment(): void {
    if (!this.canComment() || this.isSavingComment()) return;
    const content = this.commentContent.trim();
    if (!content) {
      this.commentError.set('Saisissez un commentaire.');
      return;
    }
    this.isSavingComment.set(true);
    this.commentError.set('');
    this.commentSuccess.set('');
    this.examApi
      .addComment(this.examId, { content })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ comment }) => {
          this.isSavingComment.set(false);
          this.commentContent = '';
          this.commentSuccess.set('Commentaire ajouté.');
          const current = this.exam();
          if (current) {
            this.exam.set({ ...current, comments: [...current.comments, comment] });
          }
        },
        error: () => {
          this.isSavingComment.set(false);
          this.commentError.set(
            'Impossible d’ajouter le commentaire. Vérifiez votre rôle ou réessayez.',
          );
        },
      });
  }
}