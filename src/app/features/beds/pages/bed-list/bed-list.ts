import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import {
  BED_ASSIGNMENT_EVENT_LABELS,
  BED_STATUSES,
  BED_STATUS_LABELS,
  BED_TYPES,
  BED_TYPE_LABELS,
  Bed,
  BedAssignmentEvent,
  BedStatus,
  BedType,
  UNIT_KINDS,
  UNIT_KIND_LABELS,
  Unit,
  UnitKind,
} from '../../../../core/models/bed';
import { Patient } from '../../../../core/models/patient';
import { Auth } from '../../../../core/services/auth';
import { BedApi } from '../../../../core/services/bed-api';
import { PatientApi } from '../../../../core/services/patient-api';

@Component({
  imports: [DatePipe, FormsModule, RouterLink],
  selector: 'app-bed-list',
  styleUrl: './bed-list.css',
  templateUrl: './bed-list.html',
})
export class BedList {
  private readonly bedApi = inject(BedApi);
  private readonly patientApi = inject(PatientApi);
  private readonly auth = inject(Auth);
  private readonly destroyRef = inject(DestroyRef);
  private requestNumber = 0;

  readonly canManage = computed(() =>
    ['ADMIN', 'ADMIN_STAFF', 'MEDICAL'].includes(this.auth.user()?.role ?? ''),
  );
  readonly canCreate = computed(() =>
    ['ADMIN', 'ADMIN_STAFF'].includes(this.auth.user()?.role ?? ''),
  );
  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');

  readonly units = signal<Unit[]>([]);
  readonly beds = signal<Bed[]>([]);
  readonly patients = signal<Patient[]>([]);
  readonly history = signal<BedAssignmentEvent[]>([]);
  readonly historyBedId = signal('');
  readonly isLoading = signal(true);
  readonly isActing = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly statuses = BED_STATUSES;
  readonly statusLabels = BED_STATUS_LABELS;
  readonly types = BED_TYPES;
  readonly typeLabels = BED_TYPE_LABELS;
  readonly unitKinds = UNIT_KINDS;
  readonly unitKindLabels = UNIT_KIND_LABELS;
  readonly eventLabels = BED_ASSIGNMENT_EVENT_LABELS;

  selectedUnitKind: UnitKind | '' = '';
  selectedStatus: BedStatus | '' = '';
  selectedUnitId = '';

  showCreateUnit = false;
  createUnitName = '';
  createUnitKind: UnitKind = 'EMERGENCY';

  showCreateBed = false;
  createBedUnitId = '';
  createBedCode = '';
  createBedType: BedType = 'STANDARD';

  assignBedId = '';
  assignPatientId = '';
  transferBedId = '';
  transferToBedId = '';

  constructor() {
    this.load();
  }

  load(): void {
    const requestNumber = ++this.requestNumber;
    this.isLoading.set(true);
    this.errorMessage.set('');
    forkJoin({
      units: this.bedApi.listUnits(),
      beds: this.bedApi.listBeds({
        ...(this.selectedUnitKind ? { unitKind: this.selectedUnitKind } : {}),
        ...(this.selectedStatus ? { status: this.selectedStatus } : {}),
        ...(this.selectedUnitId ? { unitId: this.selectedUnitId } : {}),
      }),
      patients: this.patientApi.list({ page: 1, pageSize: 100 }),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ units, beds, patients }) => {
          if (requestNumber !== this.requestNumber) return;
          this.units.set(units.items);
          this.beds.set(beds.items);
          this.patients.set(patients.items);
          if (!this.createBedUnitId && units.items[0]) {
            this.createBedUnitId = units.items[0].id;
          }
          this.isLoading.set(false);
        },
        error: (error: HttpErrorResponse) => {
          if (requestNumber !== this.requestNumber) return;
          this.isLoading.set(false);
          this.errorMessage.set(this.describeError(error, 'Impossible de charger les lits.'));
        },
      });
  }

  unitName(unitId: string): string {
    const unit = this.units().find((item) => item.id === unitId);
    return unit ? unit.name : 'Unité indisponible';
  }

  unitKindLabel(unitId: string): string {
    const unit = this.units().find((item) => item.id === unitId);
    return unit ? UNIT_KIND_LABELS[unit.kind] : '—';
  }

  patientName(patientId: string | null): string {
    if (!patientId) return '—';
    const patient = this.patients().find((item) => item.id === patientId);
    return patient ? `${patient.firstName} ${patient.lastName}` : 'Patient indisponible';
  }

  statusLabel(status: BedStatus): string {
    return BED_STATUS_LABELS[status];
  }

  typeLabel(type: BedType): string {
    return BED_TYPE_LABELS[type];
  }

  freeBedsForTransfer(exceptBedId: string): Bed[] {
    return this.beds().filter(
      (bed) =>
        bed.id !== exceptBedId &&
        !bed.currentPatientId &&
        (bed.status === 'FREE' || bed.status === 'RESERVED'),
    );
  }

  createUnit(): void {
    if (!this.canCreate() || this.isActing()) return;
    const name = this.createUnitName.trim();
    if (!name) {
      this.errorMessage.set('Le nom du service est requis.');
      return;
    }
    this.isActing.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.bedApi
      .createUnit({ name, kind: this.createUnitKind })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActing.set(false);
          this.showCreateUnit = false;
          this.createUnitName = '';
          this.successMessage.set('Service créé.');
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.isActing.set(false);
          this.errorMessage.set(this.describeError(error, 'Impossible de créer le service.'));
        },
      });
  }

  createBed(): void {
    if (!this.canCreate() || this.isActing()) return;
    const code = this.createBedCode.trim();
    if (!this.createBedUnitId || !code) {
      this.errorMessage.set('Le service et le code lit sont requis.');
      return;
    }
    this.isActing.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.bedApi
      .createBed({ unitId: this.createBedUnitId, code, type: this.createBedType })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActing.set(false);
          this.showCreateBed = false;
          this.createBedCode = '';
          this.successMessage.set('Lit créé.');
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.isActing.set(false);
          this.errorMessage.set(this.describeError(error, 'Impossible de créer le lit.'));
        },
      });
  }

  openAssign(bed: Bed): void {
    if (!this.canManage() || bed.status === 'OCCUPIED') return;
    this.assignBedId = bed.id;
    this.assignPatientId = '';
    this.transferBedId = '';
    this.historyBedId.set('');
  }

  confirmAssign(): void {
    if (!this.assignBedId || !this.assignPatientId || this.isActing()) return;
    this.isActing.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.bedApi
      .assign(this.assignBedId, { patientId: this.assignPatientId })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActing.set(false);
          this.assignBedId = '';
          this.assignPatientId = '';
          this.successMessage.set('Patient attribué au lit.');
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.isActing.set(false);
          this.errorMessage.set(this.describeError(error, 'Impossible d’attribuer ce lit.'));
        },
      });
  }

  openTransfer(bed: Bed): void {
    if (!this.canManage() || bed.status !== 'OCCUPIED') return;
    this.transferBedId = bed.id;
    this.transferToBedId = '';
    this.assignBedId = '';
    this.historyBedId.set('');
  }

  confirmTransfer(): void {
    if (!this.transferBedId || !this.transferToBedId || this.isActing()) return;
    this.isActing.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.bedApi
      .transfer(this.transferBedId, { toBedId: this.transferToBedId })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActing.set(false);
          this.transferBedId = '';
          this.transferToBedId = '';
          this.successMessage.set('Patient transféré.');
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.isActing.set(false);
          this.errorMessage.set(this.describeError(error, 'Impossible de transférer ce patient.'));
        },
      });
  }

  release(bed: Bed): void {
    if (!this.canManage() || bed.status !== 'OCCUPIED' || this.isActing()) return;
    const confirmed = globalThis.confirm(
      `Libérer le lit ${bed.code} (${this.patientName(bed.currentPatientId)}) ?`,
    );
    if (!confirmed) return;
    this.isActing.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');
    this.bedApi
      .release(bed.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isActing.set(false);
          this.successMessage.set('Lit libéré.');
          this.load();
        },
        error: (error: HttpErrorResponse) => {
          this.isActing.set(false);
          this.errorMessage.set(this.describeError(error, 'Impossible de libérer ce lit.'));
        },
      });
  }

  showHistory(bed: Bed): void {
    this.historyBedId.set(bed.id);
    this.assignBedId = '';
    this.transferBedId = '';
    this.history.set([]);
    this.bedApi
      .history(bed.id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ items }) => this.history.set(items),
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.describeError(error, 'Impossible de charger l’historique.'));
        },
      });
  }

  closePanels(): void {
    this.assignBedId = '';
    this.transferBedId = '';
    this.historyBedId.set('');
  }

  private describeError(error: HttpErrorResponse, fallback: string): string {
    const payload = error.error as { error?: { code?: string; message?: string } } | null;
    return payload?.error?.message?.trim() || fallback;
  }
}
