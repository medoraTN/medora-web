import { DatePipe } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { OperatingRoom } from '../../../../core/models/intervention';
import { Patient } from '../../../../core/models/patient';
import {
  RESERVATION_SERVICE_TYPES,
  RESERVATION_SERVICE_TYPE_LABELS,
  Reservation,
  ReservationServiceType,
  ReservationSlot,
} from '../../../../core/models/reservation';
import { Auth } from '../../../../core/services/auth';
import { InterventionApi } from '../../../../core/services/intervention-api';
import { PatientApi } from '../../../../core/services/patient-api';
import { ReservationApi } from '../../../../core/services/reservation-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-reservation-form',
  styleUrl: './reservation-form.css',
  templateUrl: './reservation-form.html',
})
export class ReservationForm {
  private readonly patientApi = inject(PatientApi);
  private readonly reservationApi = inject(ReservationApi);
  private readonly interventionApi = inject(InterventionApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(Auth);

  readonly patients = signal<Patient[]>([]);
  readonly rooms = signal<OperatingRoom[]>([]);
  readonly slots = signal<ReservationSlot[]>([]);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly isEditing = signal(false);
  readonly slotsLoading = signal(false);
  readonly errorMessage = signal('');
  readonly patientError = signal('');
  readonly minDate = this.localDate(new Date());
  readonly serviceTypes = RESERVATION_SERVICE_TYPES;
  readonly serviceTypeLabels = RESERVATION_SERVICE_TYPE_LABELS;

  patientId = '';
  serviceType: ReservationServiceType = 'CONSULTATION';
  service = '';
  practitioner = '';
  examination = '';
  roomId = '';
  scheduledDate = '';
  selectedSlotStart = '';
  durationMinutes = 30;
  private reservationId = '';
  private currentScheduledAt = '';

  constructor() {
    this.loadPatients();
    this.loadRooms();
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.reservationId = id;
      this.isEditing.set(true);
      this.loadReservation(id);
    } else {
      this.isLoading.set(false);
    }
  }

  onScheduleInputsChanged(): void {
    if (!this.scheduledDate || !this.serviceType || !this.durationMinutes) {
      this.slots.set([]);
      return;
    }
    if (this.serviceType === 'OR' && !this.roomId) {
      this.slots.set([]);
      return;
    }
    this.slotsLoading.set(true);
    this.reservationApi
      .listSlots({
        date: this.scheduledDate,
        serviceType: this.serviceType,
        durationMinutes: Number(this.durationMinutes),
        ...(this.roomId ? { roomId: this.roomId } : {}),
        ...(this.reservationId ? { excludeReservationId: this.reservationId } : {}),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items }) => {
          this.slots.set(items);
          this.slotsLoading.set(false);
          if (
            this.selectedSlotStart &&
            !items.some((slot) => slot.start === this.selectedSlotStart && slot.available)
          ) {
            this.selectedSlotStart = '';
          }
        },
        error: () => {
          this.slotsLoading.set(false);
          this.errorMessage.set('Impossible de charger les créneaux disponibles.');
        },
      });
  }

  save(): void {
    this.errorMessage.set('');
    if (!['ADMIN', 'ADMIN_STAFF', 'MEDICAL'].includes(this.auth.user()?.role ?? '')) {
      this.errorMessage.set('Votre rôle ne permet pas de gérer les réservations.');
      return;
    }
    if (!this.isValid()) {
      this.errorMessage.set(
        'Vérifiez le patient, le service, le créneau disponible et la durée.',
      );
      return;
    }

    const scheduledAt = this.selectedSlotStart;
    const basePayload = {
      serviceType: this.serviceType,
      service: this.service.trim() || this.serviceTypeLabels[this.serviceType],
      practitioner: this.practitioner.trim() || null,
      examination: this.examination.trim() || null,
      roomId: this.serviceType === 'OR' ? this.roomId : null,
      scheduledAt,
      durationMinutes: Number(this.durationMinutes),
    };

    this.isSaving.set(true);
    const request =
      this.isEditing() && this.currentScheduledAt !== scheduledAt
        ? this.reservationApi.reschedule(this.reservationId, {
            scheduledAt,
            durationMinutes: basePayload.durationMinutes,
            roomId: basePayload.roomId,
          })
        : this.isEditing()
          ? this.reservationApi.update(this.reservationId, basePayload)
          : this.reservationApi.create({ ...basePayload, patientId: this.patientId });

    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving.set(false);
        void this.router.navigate(['/reservations']);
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

  private loadRooms(): void {
    this.interventionApi
      .listRooms()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items }) => this.rooms.set(items),
        error: () => this.rooms.set([]),
      });
  }

  private loadReservation(id: string): void {
    this.reservationApi
      .list({})
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items }) => {
          const reservation = items.find((item) => item.id === id);
          if (!reservation) {
            this.errorMessage.set('Réservation introuvable.');
            this.isLoading.set(false);
            return;
          }
          this.applyReservation(reservation);
          this.isLoading.set(false);
          this.onScheduleInputsChanged();
        },
        error: () => {
          this.errorMessage.set('Impossible de charger la réservation.');
          this.isLoading.set(false);
        },
      });
  }

  private applyReservation(reservation: Reservation): void {
    this.patientId = reservation.patientId;
    this.serviceType = reservation.serviceType;
    this.service = reservation.service;
    this.practitioner = reservation.practitioner ?? '';
    this.examination = reservation.examination ?? '';
    this.roomId = reservation.roomId ?? '';
    this.durationMinutes = reservation.durationMinutes;
    this.scheduledDate = reservation.scheduledAt.slice(0, 10);
    this.selectedSlotStart = reservation.scheduledAt;
    this.currentScheduledAt = reservation.scheduledAt;
  }

  private isValid(): boolean {
    if (!this.serviceType || !this.scheduledDate || !this.selectedSlotStart) return false;
    if (!this.isEditing() && !this.patientId) return false;
    if (this.serviceType === 'OR' && !this.roomId) return false;
    if (!Number.isFinite(this.durationMinutes) || this.durationMinutes < 1) return false;
    return true;
  }

  private localDate(date: Date): string {
    const offset = date.getTimezoneOffset();
    return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
  }

  private validationMessage(error: unknown): string {
    const payload = error as {
      error?: { error?: { message?: string; code?: string } };
      status?: number;
    };
    const code = payload?.error?.error?.code;
    if (code === 'RESERVATION_SCHEDULE_CONFLICT') {
      return 'Ce créneau est déjà pris pour ce service ou cette salle.';
    }
    return (
      payload?.error?.error?.message?.trim() ||
      'Impossible d’enregistrer la réservation. Vérifiez les champs.'
    );
  }
}
