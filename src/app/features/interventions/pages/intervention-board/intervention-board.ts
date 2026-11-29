import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Patient } from '../../../../core/models/patient';
import {
  INTERVENTION_STATUSES,
  INTERVENTION_STATUS_LABELS,
  INTERVENTION_STATUS_TRANSITIONS,
  Intervention,
  InterventionHistory,
  InterventionStatus,
  OPERATING_ROOM_STATUSES,
  OPERATING_ROOM_STATUS_LABELS,
  OperatingRoom,
  OperatingRoomStatus,
} from '../../../../core/models/intervention';
import { Auth } from '../../../../core/services/auth';
import { InterventionApi } from '../../../../core/services/intervention-api';
import { PatientApi } from '../../../../core/services/patient-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-intervention-board',
  styleUrl: './intervention-board.css',
  templateUrl: './intervention-board.html',
})
export class InterventionBoard {
  private readonly api = inject(InterventionApi);
  private readonly patientApi = inject(PatientApi);
  private readonly auth = inject(Auth);
  private readonly destroyRef = inject(DestroyRef);
  private requestNumber = 0;

  readonly canManage = computed(() =>
    ['ADMIN', 'ADMIN_STAFF', 'MEDICAL'].includes(this.auth.user()?.role ?? ''),
  );
  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');
  readonly rooms = signal<OperatingRoom[]>([]);
  readonly interventions = signal<Intervention[]>([]);
  readonly patients = signal<Patient[]>([]);
  readonly history = signal<InterventionHistory[]>([]);
  readonly historyTitle = signal('');
  readonly isLoading = signal(true);
  readonly isActing = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly statuses = INTERVENTION_STATUSES;
  readonly statusLabels = INTERVENTION_STATUS_LABELS;
  readonly roomStatuses = OPERATING_ROOM_STATUSES;
  readonly roomStatusLabels = OPERATING_ROOM_STATUS_LABELS;
  readonly visibleRooms = computed(() =>
    this.rooms().filter((room) => !this.selectedRoomId || room.id === this.selectedRoomId),
  );

  selectedDate = new Date().toISOString().slice(0, 10);
  selectedRoomId = '';
  selectedStatus: InterventionStatus | '' = '';
  showRoomForm = false;
  roomName = '';
  roomService = '';
  roomStatus: OperatingRoomStatus = 'AVAILABLE';
  showInterventionForm = false;
  editingId = '';
  patientId = '';
  operatingRoomId = '';
  surgeon = '';
  scheduledAt = '';
  durationMinutes = 60;

  constructor() {
    this.load();
  }

  load(): void {
    const requestNumber = ++this.requestNumber;
    this.isLoading.set(true);
    this.errorMessage.set('');
    forkJoin({
      rooms: this.api.listRooms(),
      interventions: this.api.list({
        ...(this.selectedDate ? { date: this.selectedDate } : {}),
        ...(this.selectedRoomId ? { operatingRoomId: this.selectedRoomId } : {}),
        ...(this.selectedStatus ? { status: this.selectedStatus } : {}),
      }),
      patients: this.patientApi.list({ page: 1, pageSize: 100 }),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          if (requestNumber !== this.requestNumber) return;
          this.rooms.set(result.rooms.items);
          this.interventions.set(result.interventions.items);
          this.patients.set(result.patients.items);
          this.isLoading.set(false);
        },
        error: () => {
          if (requestNumber !== this.requestNumber) return;
          this.errorMessage.set('Impossible de charger le planning du bloc. Réessayez.');
          this.isLoading.set(false);
        },
      });
  }

  roomItems(roomId: string): Intervention[] {
    return this.interventions().filter((item) => item.operatingRoomId === roomId);
  }
  patientName(id: string): string {
    const patient = this.patients().find((item) => item.id === id);
    return patient
      ? `${patient.firstName} ${patient.lastName} · ${patient.recordNumber}`
      : 'Patient indisponible';
  }
  allowedStatuses(item: Intervention): InterventionStatus[] {
    return INTERVENTION_STATUS_TRANSITIONS[item.status];
  }
  editable(item: Intervention): boolean {
    return this.canManage() && item.status === 'PLANNED';
  }

  openCreate(): void {
    this.editingId = '';
    this.patientId = '';
    this.operatingRoomId = this.selectedRoomId || this.rooms()[0]?.id || '';
    this.surgeon = '';
    this.scheduledAt = `${this.selectedDate || new Date().toISOString().slice(0, 10)}T09:00`;
    this.durationMinutes = 60;
    this.showInterventionForm = true;
  }
  edit(item: Intervention): void {
    if (!this.editable(item)) return;
    const local = new Date(
      new Date(item.scheduledAt).getTime() -
        new Date(item.scheduledAt).getTimezoneOffset() * 60_000,
    );
    this.editingId = item.id;
    this.patientId = item.patientId;
    this.operatingRoomId = item.operatingRoomId;
    this.surgeon = item.surgeon;
    this.scheduledAt = local.toISOString().slice(0, 16);
    this.durationMinutes = item.durationMinutes;
    this.showInterventionForm = true;
  }
  saveIntervention(): void {
    if (
      !this.canManage() ||
      this.isActing() ||
      !this.patientId ||
      !this.operatingRoomId ||
      !this.surgeon.trim() ||
      !this.scheduledAt
    )
      return;
    this.isActing.set(true);
    this.errorMessage.set('');
    const payload = {
      patientId: this.patientId,
      operatingRoomId: this.operatingRoomId,
      surgeon: this.surgeon.trim(),
      scheduledAt: new Date(this.scheduledAt).toISOString(),
      durationMinutes: Number(this.durationMinutes),
    };
    const request = this.editingId
      ? this.api.update(this.editingId, payload)
      : this.api.create(payload);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        const wasEditing = Boolean(this.editingId);
        this.showInterventionForm = false;
        this.successMessage.set(wasEditing ? 'Intervention modifiée.' : 'Intervention planifiée.');
        this.isActing.set(false);
        this.load();
      },
      error: (error: HttpErrorResponse) => {
        this.isActing.set(false);
        this.errorMessage.set(
          error.error?.error?.message ?? 'Impossible d’enregistrer l’intervention.',
        );
      },
    });
  }
  changeStatus(item: Intervention, event: Event): void {
    const status = (event.target as HTMLSelectElement).value as InterventionStatus;
    if (!this.allowedStatuses(item).includes(status)) return;
    this.api
      .update(item.id, { status })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage.set('Statut mis à jour.');
          this.load();
        },
        error: (error: HttpErrorResponse) =>
          this.errorMessage.set(error.error?.error?.message ?? 'Mise à jour impossible.'),
      });
  }
  cancel(item: Intervention): void {
    if (
      !this.editable(item) ||
      !globalThis.confirm(`Annuler l’intervention de ${this.patientName(item.patientId)} ?`)
    )
      return;
    this.api
      .cancel(item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage.set('Intervention annulée.');
          this.load();
        },
        error: (error: HttpErrorResponse) =>
          this.errorMessage.set(error.error?.error?.message ?? 'Annulation impossible.'),
      });
  }
  createRoom(): void {
    if (!this.roomName.trim() || !this.roomService.trim() || this.isActing()) return;
    this.isActing.set(true);
    this.api
      .createRoom({
        name: this.roomName.trim(),
        service: this.roomService.trim(),
        status: this.roomStatus,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.roomName = '';
          this.roomService = '';
          this.roomStatus = 'AVAILABLE';
          this.showRoomForm = false;
          this.isActing.set(false);
          this.successMessage.set('Salle créée.');
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.isActing.set(false);
          this.errorMessage.set(error.error?.error?.message ?? 'Création de salle impossible.');
        },
      });
  }
  changeRoomStatus(room: OperatingRoom, event: Event): void {
    const status = (event.target as HTMLSelectElement).value as OperatingRoomStatus;
    this.api
      .updateRoomStatus(room.id, status)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.successMessage.set('État de la salle mis à jour.');
          this.load();
        },
        error: (error: HttpErrorResponse) =>
          this.errorMessage.set(error.error?.error?.message ?? 'Mise à jour impossible.'),
      });
  }
  showHistory(item: Intervention): void {
    this.historyTitle.set(`Historique · ${this.patientName(item.patientId)}`);
    this.api
      .history(item.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => this.history.set(result.items),
        error: () => this.errorMessage.set('Impossible de charger l’historique.'),
      });
  }
  closeHistory(): void {
    this.history.set([]);
    this.historyTitle.set('');
  }
}
