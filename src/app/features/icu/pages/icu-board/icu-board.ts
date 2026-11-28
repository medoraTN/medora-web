import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Bed, BED_STATUS_LABELS, BedStatus } from '../../../../core/models/bed';
import {
  ICU_CONDITIONS,
  ICU_CONDITION_LABELS,
  ICU_STAY_EVENT_LABELS,
  IcuCondition,
  IcuStay,
  IcuStayEvent,
} from '../../../../core/models/icu';
import { Patient } from '../../../../core/models/patient';
import { Auth } from '../../../../core/services/auth';
import { BedApi } from '../../../../core/services/bed-api';
import { IcuApi } from '../../../../core/services/icu-api';
import { PatientApi } from '../../../../core/services/patient-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-icu-board',
  styleUrl: './icu-board.css',
  templateUrl: './icu-board.html',
})
export class IcuBoard {
  private readonly icuApi = inject(IcuApi);
  private readonly bedApi = inject(BedApi);
  private readonly patientApi = inject(PatientApi);
  private readonly auth = inject(Auth);
  private readonly destroyRef = inject(DestroyRef);
  private requestNumber = 0;

  readonly canManage = computed(() =>
    ['ADMIN', 'ADMIN_STAFF', 'MEDICAL'].includes(this.auth.user()?.role ?? ''),
  );
  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');

  readonly stays = signal<IcuStay[]>([]);
  readonly beds = signal<Bed[]>([]);
  readonly patients = signal<Patient[]>([]);
  readonly history = signal<IcuStayEvent[]>([]);
  readonly historyStayId = signal('');
  readonly isLoading = signal(true);
  readonly isActing = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly showAdmitForm = signal(false);

  readonly conditions = ICU_CONDITIONS;
  readonly conditionLabels = ICU_CONDITION_LABELS;
  readonly eventLabels = ICU_STAY_EVENT_LABELS;
  readonly statusLabels = BED_STATUS_LABELS;

  admitPatientId = '';
  admitBedId = '';
  admitCondition: IcuCondition = 'STABLE';
  admitNotes = '';
  editingNotesStayId = '';
  notesDraft = '';

  readonly freeIcuBeds = computed(() =>
    this.beds().filter((bed) => !bed.currentPatientId && (bed.status === 'FREE' || bed.status === 'RESERVED')),
  );
  readonly occupiedIcuBeds = computed(() => this.beds().filter((bed) => bed.status === 'OCCUPIED'));

  constructor() {
    this.load();
  }

  load(): void {
    const requestNumber = ++this.requestNumber;
    this.isLoading.set(true);
    this.errorMessage.set('');
    forkJoin({
      stays: this.icuApi.list({ activeOnly: true }),
      beds: this.bedApi.listBeds({ unitKind: 'ICU' }),
      patients: this.patientApi.list({ page: 1, pageSize: 100 }),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ stays, beds, patients }) => {
          if (requestNumber !== this.requestNumber) return;
          this.stays.set(stays.items);
          this.beds.set(beds.items);
          this.patients.set(patients.items);
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          if (requestNumber !== this.requestNumber) return;
          this.isLoading.set(false);
          this.errorMessage.set(this.describeError(error, 'Impossible de charger l’ICU.'));
        },
      });
  }

  patientName(patientId: string): string {
    const patient = this.patients().find((item) => item.id === patientId);
    return patient ? `${patient.firstName} ${patient.lastName}` : 'Patient indisponible';
  }

  bedCode(bedId: string): string {
    return this.beds().find((item) => item.id === bedId)?.code ?? 'Lit indisponible';
  }

  conditionLabel(condition: IcuCondition): string {
    return ICU_CONDITION_LABELS[condition];
  }

  statusLabel(status: BedStatus): string {
    return BED_STATUS_LABELS[status];
  }

  admit(): void {
    if (!this.canManage() || this.isActing()) return;
    if (!this.admitPatientId || !this.admitBedId) {
      this.errorMessage.set('Le patient et le lit ICU sont requis.');
      return;
    }
    this.isActing.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.icuApi
      .admit({
        patientId: this.admitPatientId,
        bedId: this.admitBedId,
        condition: this.admitCondition,
        internalNotes: this.admitNotes.trim() || null,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActing.set(false);
          this.showAdmitForm.set(false);
          this.admitPatientId = '';
          this.admitBedId = '';
          this.admitCondition = 'STABLE';
          this.admitNotes = '';
          this.successMessage.set('Entrée ICU enregistrée.');
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.isActing.set(false);
          this.errorMessage.set(this.describeError(error, 'Impossible d’admettre ce patient.'));
        },
      });
  }

  setCondition(stay: IcuStay, condition: IcuCondition): void {
    if (!this.canManage() || this.isActing() || stay.condition === condition) return;
    this.isActing.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.icuApi
      .updateCondition(stay.id, { condition })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActing.set(false);
          this.successMessage.set('État du patient mis à jour.');
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.isActing.set(false);
          this.errorMessage.set(this.describeError(error, 'Impossible de mettre à jour l’état.'));
        },
      });
  }

  openNotes(stay: IcuStay): void {
    this.editingNotesStayId = stay.id;
    this.notesDraft = stay.internalNotes ?? '';
    this.historyStayId.set('');
  }

  saveNotes(stay: IcuStay): void {
    if (!this.canManage() || this.isActing()) return;
    this.isActing.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.icuApi
      .updateNotes(stay.id, { internalNotes: this.notesDraft.trim() || null })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActing.set(false);
          this.editingNotesStayId = '';
          this.successMessage.set('Commentaire enregistré.');
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.isActing.set(false);
          this.errorMessage.set(this.describeError(error, 'Impossible d’enregistrer le commentaire.'));
        },
      });
  }

  discharge(stay: IcuStay): void {
    if (!this.canManage() || this.isActing()) return;
    const confirmed = globalThis.confirm(
      `Enregistrer la sortie ICU de ${this.patientName(stay.patientId)} (lit ${this.bedCode(stay.bedId)}) ?`,
    );
    if (!confirmed) return;
    this.isActing.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.icuApi
      .discharge(stay.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActing.set(false);
          this.successMessage.set('Sortie ICU enregistrée. Le lit a été libéré.');
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.isActing.set(false);
          this.errorMessage.set(this.describeError(error, 'Impossible d’enregistrer la sortie.'));
        },
      });
  }

  showHistory(stay: IcuStay): void {
    this.historyStayId.set(stay.id);
    this.editingNotesStayId = '';
    this.history.set([]);
    this.icuApi
      .history(stay.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items }) => this.history.set(items),
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.describeError(error, 'Impossible de charger l’historique.'));
        },
      });
  }

  closePanels(): void {
    this.historyStayId.set('');
    this.editingNotesStayId = '';
  }

  private describeError(error: HttpErrorResponse, fallback: string): string {
    const payload = error.error as { error?: { message?: string } } | null;
    return payload?.error?.message?.trim() || fallback;
  }
}
