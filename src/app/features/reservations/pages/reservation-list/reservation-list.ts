import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Patient } from '../../../../core/models/patient';
import {
  RESERVATION_HISTORY_ACTION_LABELS,
  RESERVATION_SERVICE_TYPES,
  RESERVATION_SERVICE_TYPE_LABELS,
  RESERVATION_STATUSES,
  RESERVATION_STATUS_LABELS,
  Reservation,
  ReservationHistory,
  ReservationHistoryAction,
  ReservationServiceType,
  ReservationStatus,
} from '../../../../core/models/reservation';
import { Auth } from '../../../../core/services/auth';
import { PatientApi } from '../../../../core/services/patient-api';
import { ReservationApi } from '../../../../core/services/reservation-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-reservation-list',
  styleUrl: './reservation-list.css',
  templateUrl: './reservation-list.html',
})
export class ReservationList {
  private readonly patientApi = inject(PatientApi);
  private readonly reservationApi = inject(ReservationApi);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(Auth);
  private requestNumber = 0;

  readonly canManage = computed(() =>
    ['ADMIN', 'ADMIN_STAFF', 'MEDICAL'].includes(this.auth.user()?.role ?? ''),
  );
  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');
  readonly reservations = signal<Reservation[]>([]);
  readonly patients = signal<Patient[]>([]);
  readonly historyItems = signal<ReservationHistory[]>([]);
  readonly historyReservationId = signal('');
  readonly statuses = RESERVATION_STATUSES;
  readonly statusLabels = RESERVATION_STATUS_LABELS;
  readonly serviceTypes = RESERVATION_SERVICE_TYPES;
  readonly serviceTypeLabels = RESERVATION_SERVICE_TYPE_LABELS;
  readonly isLoading = signal(true);
  readonly historyLoading = signal(false);
  readonly cancellingId = signal('');
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  viewMode: 'day' | 'week' = 'day';
  selectedDate = new Date().toISOString().slice(0, 10);
  selectedStatus: ReservationStatus | '' = '';
  selectedServiceType: ReservationServiceType | '' = '';

  constructor() {
    this.loadReservations();
  }

  loadReservations(): void {
    const requestNumber = ++this.requestNumber;
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const query =
      this.viewMode === 'week'
        ? {
            dateFrom: this.weekStart(this.selectedDate || this.today()),
            dateTo: this.weekEnd(this.selectedDate || this.today()),
            ...(this.selectedStatus ? { status: this.selectedStatus } : {}),
            ...(this.selectedServiceType ? { serviceType: this.selectedServiceType } : {}),
          }
        : {
            ...(this.selectedDate ? { date: this.selectedDate } : {}),
            ...(this.selectedStatus ? { status: this.selectedStatus } : {}),
            ...(this.selectedServiceType ? { serviceType: this.selectedServiceType } : {}),
          };

    forkJoin({
      reservations: this.reservationApi.list(query),
      patients: this.patientApi.list({ page: 1, pageSize: 100 }),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ reservations, patients }) => {
          if (requestNumber !== this.requestNumber) return;
          this.reservations.set(
            [...reservations.items].sort(
              (a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
            ),
          );
          this.patients.set(patients.items);
          this.isLoading.set(false);
        },
        error: () => {
          if (requestNumber !== this.requestNumber) return;
          this.errorMessage.set(
            'Impossible de charger les réservations. Réessayez dans un instant.',
          );
          this.isLoading.set(false);
        },
      });
  }

  setViewMode(mode: 'day' | 'week'): void {
    this.viewMode = mode;
    if (!this.selectedDate) this.selectedDate = this.today();
    this.loadReservations();
  }

  clearDate(): void {
    this.selectedDate = '';
    this.viewMode = 'day';
    this.loadReservations();
  }

  statusLabel(status: ReservationStatus): string {
    return RESERVATION_STATUS_LABELS[status];
  }

  serviceTypeLabel(type: ReservationServiceType): string {
    return RESERVATION_SERVICE_TYPE_LABELS[type];
  }

  historyActionLabel(action: ReservationHistoryAction): string {
    return RESERVATION_HISTORY_ACTION_LABELS[action];
  }

  patientName(patientId: string): string {
    const patient = this.patients().find((item) => item.id === patientId);
    return patient ? `${patient.firstName} ${patient.lastName}` : 'Patient indisponible';
  }

  isToday(reservation: Reservation): boolean {
    return reservation.scheduledAt.slice(0, 10) === this.today();
  }

  canEdit(reservation: Reservation): boolean {
    return (
      this.canManage() &&
      ['PENDING', 'CONFIRMED', 'POSTPONED', 'IN_PROGRESS'].includes(reservation.status)
    );
  }

  canCancel(reservation: Reservation): boolean {
    return (
      this.canManage() &&
      ['PENDING', 'CONFIRMED', 'POSTPONED', 'IN_PROGRESS'].includes(reservation.status)
    );
  }

  openHistory(reservation: Reservation): void {
    this.historyReservationId.set(reservation.id);
    this.historyLoading.set(true);
    this.historyItems.set([]);
    this.reservationApi
      .history(reservation.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items }) => {
          this.historyItems.set(items);
          this.historyLoading.set(false);
        },
        error: () => {
          this.historyLoading.set(false);
          this.errorMessage.set('Impossible de charger l’historique.');
        },
      });
  }

  closeHistory(): void {
    this.historyReservationId.set('');
    this.historyItems.set([]);
  }

  cancelReservation(reservation: Reservation): void {
    if (!this.canCancel(reservation) || this.cancellingId()) return;
    const reason = globalThis.prompt(
      `Annuler la réservation de ${this.patientName(reservation.patientId)} pour ${reservation.service} ?\nMotif (facultatif) :`,
      '',
    );
    if (reason === null) return;

    this.errorMessage.set('');
    this.successMessage.set('');
    this.cancellingId.set(reservation.id);
    this.reservationApi
      .cancel(reservation.id, reason.trim() || null)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.cancellingId.set('');
          this.loadReservations();
          this.successMessage.set('La réservation a été annulée.');
        },
        error: () => {
          this.cancellingId.set('');
          this.errorMessage.set('Impossible d’annuler cette réservation. Réessayez.');
        },
      });
  }

  createReservation(): void {
    void this.router.navigate(['/reservations/new']);
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private weekStart(date: string): string {
    const value = new Date(`${date}T00:00:00.000Z`);
    const day = value.getUTCDay();
    const offset = day === 0 ? -6 : 1 - day;
    value.setUTCDate(value.getUTCDate() + offset);
    return value.toISOString().slice(0, 10);
  }

  private weekEnd(date: string): string {
    const start = new Date(`${this.weekStart(date)}T00:00:00.000Z`);
    start.setUTCDate(start.getUTCDate() + 6);
    return start.toISOString().slice(0, 10);
  }
}
