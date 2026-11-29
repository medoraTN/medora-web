import { DatePipe } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Patient } from '../../../../core/models/patient';
import {
  RESERVATION_REMINDER_STATUSES,
  RESERVATION_SERVICE_TYPES,
  RESERVATION_SERVICE_TYPE_LABELS,
  RESERVATION_STATUS_LABELS,
  Reservation,
  ReservationReminderStatus,
  ReservationServiceType,
  ReservationStatus,
} from '../../../../core/models/reservation';
import { Auth } from '../../../../core/services/auth';
import { PatientApi } from '../../../../core/services/patient-api';
import { ReservationApi } from '../../../../core/services/reservation-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-reservation-reminders',
  styleUrl: './reservation-reminders.css',
  templateUrl: './reservation-reminders.html',
})
export class ReservationReminders {
  private readonly patientApi = inject(PatientApi);
  private readonly reservationApi = inject(ReservationApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(Auth);
  private requestNumber = 0;

  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');
  readonly reservations = signal<Reservation[]>([]);
  readonly patients = signal<Patient[]>([]);
  readonly statuses = RESERVATION_REMINDER_STATUSES;
  readonly statusLabels = RESERVATION_STATUS_LABELS;
  readonly serviceTypes = RESERVATION_SERVICE_TYPES;
  readonly serviceTypeLabels = RESERVATION_SERVICE_TYPE_LABELS;
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');
  readonly windowLabel = signal('');

  selectedDate = '';
  selectedStatus: ReservationReminderStatus | '' = '';
  selectedServiceType: ReservationServiceType | '' = '';

  constructor() {
    this.loadReminders();
  }

  loadReminders(): void {
    const requestNumber = ++this.requestNumber;
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.windowLabel.set(this.describeWindow());

    forkJoin({
      reminders: this.reservationApi.listReminders({
        ...(this.selectedDate ? { date: this.selectedDate } : {}),
        ...(this.selectedStatus ? { status: this.selectedStatus } : {}),
        ...(this.selectedServiceType ? { serviceType: this.selectedServiceType } : {}),
      }),
      patients: this.patientApi.list({ page: 1, pageSize: 100 }),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ reminders, patients }) => {
          if (requestNumber !== this.requestNumber) return;
          this.reservations.set(reminders.items);
          this.patients.set(patients.items);
          this.isLoading.set(false);
        },
        error: () => {
          if (requestNumber !== this.requestNumber) return;
          this.errorMessage.set(
            'Impossible de charger les rappels de réservation. Réessayez dans un instant.',
          );
          this.isLoading.set(false);
        },
      });
  }

  clearDate(): void {
    this.selectedDate = '';
    this.loadReminders();
  }

  statusLabel(status: ReservationStatus): string {
    return RESERVATION_STATUS_LABELS[status];
  }

  serviceTypeLabel(type: ReservationServiceType): string {
    return RESERVATION_SERVICE_TYPE_LABELS[type];
  }

  patientName(patientId: string): string {
    const patient = this.patients().find((item) => item.id === patientId);
    return patient ? `${patient.firstName} ${patient.lastName}` : 'Patient indisponible';
  }

  isToday(reservation: Reservation): boolean {
    return reservation.scheduledAt.slice(0, 10) === this.today();
  }

  private today(): string {
    return new Date().toISOString().slice(0, 10);
  }

  private describeWindow(): string {
    if (this.selectedDate) {
      return `le ${this.selectedDate}`;
    }
    const start = this.today();
    const end = new Date(`${start}T00:00:00.000Z`);
    end.setUTCDate(end.getUTCDate() + 7);
    return `du ${start} au ${end.toISOString().slice(0, 10)}`;
  }
}
