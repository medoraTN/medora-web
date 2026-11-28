import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Auth } from '../../../../core/services/auth';
import { PatientApi } from '../../../../core/services/patient-api';
import { TrackingApi } from '../../../../core/services/tracking-api';
import { TrackingBoard } from './tracking-board';

describe('TrackingBoard', () => {
  let fixture: ComponentFixture<TrackingBoard>;
  let component: TrackingBoard;
  let trackingApi: { list: ReturnType<typeof vi.fn> };
  let patientApi: { list: ReturnType<typeof vi.fn> };

  const item = {
    id: 'stay-1',
    kind: 'ICU' as const,
    patientId: 'patient-1',
    location: 'ICU-01',
    status: 'WATCH',
    lastComment: 'Suivi',
    occurredAt: '2030-01-01T10:00:00.000Z',
  };
  const patient = {
    id: 'patient-1',
    recordNumber: 'D-1001',
    firstName: 'Alex',
    lastName: 'Patient',
  };

  beforeEach(async () => {
    trackingApi = { list: vi.fn().mockReturnValue(of({ items: [item] })) };
    patientApi = { list: vi.fn().mockReturnValue(of({ items: [patient], pagination: {} })) };
    await TestBed.configureTestingModule({
      imports: [TrackingBoard],
      providers: [
        provideRouter([]),
        { provide: TrackingApi, useValue: trackingApi },
        { provide: PatientApi, useValue: patientApi },
        { provide: Auth, useValue: { user: () => ({ role: 'SUPERVISOR' }) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(TrackingBoard);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the active tracking list with patient names', () => {
    expect(trackingApi.list).toHaveBeenCalledWith({ date: component.selectedDate });
    expect(component.patientName('patient-1')).toBe('Alex Patient');
    expect(component.items()).toEqual([item]);
  });

  it('applies service, status and date filters', () => {
    component.selectedService = 'OR';
    component.selectedStatus = 'PLANNED';
    component.selectedDate = '2030-06-01';
    component.load();
    expect(trackingApi.list).toHaveBeenLastCalledWith({
      service: 'OR',
      status: 'PLANNED',
      date: '2030-06-01',
    });
  });

  it('shows loading error state when the request fails', () => {
    trackingApi.list.mockReturnValue(throwError(() => new Error('offline')));
    component.load();
    expect(component.isLoading()).toBe(false);
    expect(component.errorMessage()).toContain('Impossible de charger le suivi');
  });

  it('renders an empty state when there are no active rows', () => {
    trackingApi.list.mockReturnValue(of({ items: [] }));
    component.load();
    fixture.detectChanges();
    expect(component.items()).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain('Aucun patient actif');
  });
});
