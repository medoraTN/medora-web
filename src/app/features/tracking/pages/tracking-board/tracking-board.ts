import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Patient } from '../../../../core/models/patient';
import {
  TRACKING_SERVICES,
  TRACKING_SERVICE_LABELS,
  TRACKING_STATUSES,
  TRACKING_STATUS_LABELS,
  TrackingItem,
  TrackingService,
} from '../../../../core/models/tracking';
import { Auth } from '../../../../core/services/auth';
import { PatientApi } from '../../../../core/services/patient-api';
import { TrackingApi } from '../../../../core/services/tracking-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-tracking-board',
  styleUrl: './tracking-board.css',
  templateUrl: './tracking-board.html',
})
export class TrackingBoard {
  private readonly trackingApi = inject(TrackingApi);
  private readonly patientApi = inject(PatientApi);
  private readonly auth = inject(Auth);
  private readonly destroyRef = inject(DestroyRef);
  private requestNumber = 0;

  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');
  readonly items = signal<TrackingItem[]>([]);
  readonly patients = signal<Patient[]>([]);
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');

  readonly services = TRACKING_SERVICES;
  readonly serviceLabels = TRACKING_SERVICE_LABELS;
  readonly statuses = TRACKING_STATUSES;
  readonly statusLabels = TRACKING_STATUS_LABELS;

  selectedService: TrackingService | '' = '';
  selectedStatus = '';
  selectedDate = new Date().toISOString().slice(0, 10);

  constructor() {
    this.load();
  }

  load(): void {
    const requestNumber = ++this.requestNumber;
    this.isLoading.set(true);
    this.errorMessage.set('');
    forkJoin({
      tracking: this.trackingApi.list({
        ...(this.selectedService ? { service: this.selectedService } : {}),
        ...(this.selectedStatus ? { status: this.selectedStatus } : {}),
        ...(this.selectedDate ? { date: this.selectedDate } : {}),
      }),
      patients: this.patientApi.list({ page: 1, pageSize: 100 }),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ tracking, patients }) => {
          if (requestNumber !== this.requestNumber) return;
          this.items.set(tracking.items);
          this.patients.set(patients.items);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          if (requestNumber !== this.requestNumber) return;
          this.isLoading.set(false);
          const payload = error.error as { error?: { message?: string } } | null;
          this.errorMessage.set(
            payload?.error?.message?.trim() || 'Impossible de charger le suivi Bloc / ICU.',
          );
        },
      });
  }

  patientName(patientId: string): string {
    const patient = this.patients().find((item) => item.id === patientId);
    return patient ? `${patient.firstName} ${patient.lastName}` : 'Patient indisponible';
  }

  serviceLabel(kind: TrackingService): string {
    return TRACKING_SERVICE_LABELS[kind];
  }

  statusLabel(status: string): string {
    return TRACKING_STATUS_LABELS[status as keyof typeof TRACKING_STATUS_LABELS] ?? status;
  }

  clearFilters(): void {
    this.selectedService = '';
    this.selectedStatus = '';
    this.selectedDate = new Date().toISOString().slice(0, 10);
    this.load();
  }
}
