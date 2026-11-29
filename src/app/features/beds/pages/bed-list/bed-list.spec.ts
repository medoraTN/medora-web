import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Auth } from '../../../../core/services/auth';
import { BedApi } from '../../../../core/services/bed-api';
import { PatientApi } from '../../../../core/services/patient-api';
import { BedList } from './bed-list';

describe('BedList', () => {
  let fixture: ComponentFixture<BedList>;
  let component: BedList;
  let bedApi: {
    listUnits: ReturnType<typeof vi.fn>;
    listBeds: ReturnType<typeof vi.fn>;
    createUnit: ReturnType<typeof vi.fn>;
    assign: ReturnType<typeof vi.fn>;
    release: ReturnType<typeof vi.fn>;
    history: ReturnType<typeof vi.fn>;
  };
  let patientApi: { list: ReturnType<typeof vi.fn> };

  const unit = {
    id: 'unit-1',
    name: 'Urgence Centrale',
    kind: 'EMERGENCY' as const,
    createdAt: '2030-01-01T10:00:00.000Z',
    updatedAt: '2030-01-01T10:00:00.000Z',
  };
  const bed = {
    id: 'bed-1',
    unitId: 'unit-1',
    code: 'U-01',
    type: 'STANDARD' as const,
    status: 'FREE' as const,
    currentPatientId: null,
    createdAt: '2030-01-01T10:00:00.000Z',
    updatedAt: '2030-01-01T10:00:00.000Z',
  };
  const patient = {
    id: 'patient-1',
    recordNumber: 'D-1001',
    firstName: 'Alex',
    lastName: 'Patient',
  };

  beforeEach(async () => {
    bedApi = {
      listUnits: vi.fn().mockReturnValue(of({ items: [unit] })),
      listBeds: vi.fn().mockReturnValue(of({ items: [bed] })),
      createUnit: vi.fn().mockReturnValue(of({ unit })),
      assign: vi.fn().mockReturnValue(of({ bed: { ...bed, status: 'OCCUPIED', currentPatientId: patient.id } })),
      release: vi.fn().mockReturnValue(of({ bed })),
      history: vi.fn().mockReturnValue(of({ items: [] })),
    };
    patientApi = {
      list: vi.fn().mockReturnValue(of({ items: [patient], pagination: {} })),
    };
    await TestBed.configureTestingModule({
      imports: [BedList],
      providers: [
        provideRouter([]),
        { provide: BedApi, useValue: bedApi },
        { provide: PatientApi, useValue: patientApi },
        { provide: Auth, useValue: { user: () => ({ role: 'ADMIN_STAFF' }) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(BedList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads units, beds and patient names', () => {
    expect(bedApi.listBeds).toHaveBeenCalledWith({});
    expect(component.unitName('unit-1')).toBe('Urgence Centrale');
    expect(component.patientName('patient-1')).toBe('Alex Patient');
    expect(component.beds()).toEqual([bed]);
  });

  it('applies service and status filters', () => {
    component.selectedUnitKind = 'ICU';
    component.selectedStatus = 'FREE';
    component.load();
    expect(bedApi.listBeds).toHaveBeenLastCalledWith({ unitKind: 'ICU', status: 'FREE' });
  });

  it('assigns a patient to a free bed', () => {
    component.openAssign(bed);
    component.assignPatientId = 'patient-1';
    component.confirmAssign();
    expect(bedApi.assign).toHaveBeenCalledWith('bed-1', { patientId: 'patient-1' });
    expect(component.successMessage()).toBe('Patient attribué au lit.');
  });

  it('requires confirmation before releasing an occupied bed', () => {
    const occupied = { ...bed, status: 'OCCUPIED' as const, currentPatientId: 'patient-1' };
    vi.spyOn(globalThis, 'confirm').mockReturnValue(false);
    component.release(occupied);
    expect(globalThis.confirm).toHaveBeenCalled();
    expect(bedApi.release).not.toHaveBeenCalled();
  });

  it('shows a useful error when the list request fails', () => {
    bedApi.listBeds.mockReturnValue(throwError(() => new Error('offline')));
    component.load();
    expect(component.isLoading()).toBe(false);
    expect(component.errorMessage()).toContain('Impossible de charger les lits');
  });
});
