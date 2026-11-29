import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Auth } from '../../../../core/services/auth';
import { BedApi } from '../../../../core/services/bed-api';
import { IcuApi } from '../../../../core/services/icu-api';
import { PatientApi } from '../../../../core/services/patient-api';
import { IcuBoard } from './icu-board';

describe('IcuBoard', () => {
  let fixture: ComponentFixture<IcuBoard>;
  let component: IcuBoard;
  let icuApi: {
    list: ReturnType<typeof vi.fn>;
    admit: ReturnType<typeof vi.fn>;
    updateCondition: ReturnType<typeof vi.fn>;
    discharge: ReturnType<typeof vi.fn>;
    history: ReturnType<typeof vi.fn>;
  };
  let bedApi: { listBeds: ReturnType<typeof vi.fn> };
  let patientApi: { list: ReturnType<typeof vi.fn> };

  const stay = {
    id: 'stay-1',
    patientId: 'patient-1',
    bedId: 'bed-1',
    condition: 'WATCH' as const,
    internalNotes: 'Surveillance',
    admittedAt: '2030-01-01T10:00:00.000Z',
    dischargedAt: null,
    admittedById: 'user-1',
    dischargedById: null,
    createdAt: '2030-01-01T10:00:00.000Z',
    updatedAt: '2030-01-01T10:00:00.000Z',
  };
  const bed = {
    id: 'bed-1',
    unitId: 'unit-1',
    code: 'ICU-01',
    type: 'MONITORING' as const,
    status: 'OCCUPIED' as const,
    currentPatientId: 'patient-1',
    createdAt: '2030-01-01T10:00:00.000Z',
    updatedAt: '2030-01-01T10:00:00.000Z',
  };
  const freeBed = {
    ...bed,
    id: 'bed-2',
    code: 'ICU-02',
    status: 'FREE' as const,
    currentPatientId: null,
  };
  const patient = {
    id: 'patient-1',
    recordNumber: 'D-1001',
    firstName: 'Alex',
    lastName: 'Patient',
  };

  beforeEach(async () => {
    icuApi = {
      list: vi.fn().mockReturnValue(of({ items: [stay] })),
      admit: vi.fn().mockReturnValue(of({ stay })),
      updateCondition: vi.fn().mockReturnValue(of({ stay: { ...stay, condition: 'CRITICAL' } })),
      discharge: vi.fn().mockReturnValue(of({ stay: { ...stay, dischargedAt: '2030-01-02T10:00:00.000Z' } })),
      history: vi.fn().mockReturnValue(of({ items: [] })),
    };
    bedApi = { listBeds: vi.fn().mockReturnValue(of({ items: [bed, freeBed] })) };
    patientApi = { list: vi.fn().mockReturnValue(of({ items: [patient], pagination: {} })) };

    await TestBed.configureTestingModule({
      imports: [IcuBoard],
      providers: [
        provideRouter([]),
        { provide: IcuApi, useValue: icuApi },
        { provide: BedApi, useValue: bedApi },
        { provide: PatientApi, useValue: patientApi },
        { provide: Auth, useValue: { user: () => ({ role: 'MEDICAL' }) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(IcuBoard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads active ICU patients and bed capacity', () => {
    expect(icuApi.list).toHaveBeenCalledWith({ activeOnly: true });
    expect(bedApi.listBeds).toHaveBeenCalledWith({ unitKind: 'ICU' });
    expect(component.patientName('patient-1')).toBe('Alex Patient');
    expect(component.freeIcuBeds()).toHaveLength(1);
    expect(component.occupiedIcuBeds()).toHaveLength(1);
  });

  it('admits a patient onto a free ICU bed', () => {
    component.admitPatientId = 'patient-1';
    component.admitBedId = 'bed-2';
    component.admitCondition = 'STABLE';
    component.admit();
    expect(icuApi.admit).toHaveBeenCalledWith({
      patientId: 'patient-1',
      bedId: 'bed-2',
      condition: 'STABLE',
      internalNotes: null,
    });
  });

  it('requires confirmation before discharge', () => {
    vi.spyOn(globalThis, 'confirm').mockReturnValue(false);
    component.discharge(stay);
    expect(icuApi.discharge).not.toHaveBeenCalled();
  });

  it('shows a useful error when loading fails', () => {
    icuApi.list.mockReturnValue(throwError(() => new Error('offline')));
    component.load();
    expect(component.isLoading()).toBe(false);
    expect(component.errorMessage()).toContain('Impossible de charger l’ICU');
  });
});
