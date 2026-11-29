import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Auth } from '../../../../core/services/auth';
import { PatientApi } from '../../../../core/services/patient-api';
import { ReservationApi } from '../../../../core/services/reservation-api';
import { ReservationReminders } from './reservation-reminders';

describe('ReservationReminders', () => {
  let fixture: ComponentFixture<ReservationReminders>;
  let component: ReservationReminders;
  let patientApi: { list: ReturnType<typeof vi.fn> };
  let reservationApi: { listReminders: ReturnType<typeof vi.fn> };

  const today = new Date().toISOString().slice(0, 10);
  const postponed = {
    id: 'reservation-1',
    patientId: 'patient-1',
    serviceType: 'CONSULTATION' as const,
    service: 'Consultation',
    practitioner: null,
    examination: null,
    roomId: null,
    scheduledAt: `${today}T10:00:00.000Z`,
    durationMinutes: 30,
    status: 'POSTPONED' as const,
    cancelReason: null,
    previousScheduledAt: '2030-01-01T09:00:00.000Z',
    createdAt: '2030-01-01T08:00:00.000Z',
    updatedAt: '2030-01-01T08:30:00.000Z',
  };
  const patient = {
    id: 'patient-1',
    recordNumber: 'D-1001',
    firstName: 'Alex',
    lastName: 'Patient',
  };

  beforeEach(async () => {
    patientApi = { list: vi.fn().mockReturnValue(of({ items: [patient], pagination: {} })) };
    reservationApi = {
      listReminders: vi.fn().mockReturnValue(of({ items: [postponed] })),
    };
    await TestBed.configureTestingModule({
      imports: [ReservationReminders],
      providers: [
        provideRouter([]),
        { provide: PatientApi, useValue: patientApi },
        { provide: ReservationApi, useValue: reservationApi },
        { provide: Auth, useValue: { user: () => ({ role: 'ADMIN_STAFF' }) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ReservationReminders);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the default reminder window without cancelled items from the API', () => {
    expect(reservationApi.listReminders).toHaveBeenCalledWith({});
    expect(component.reservations()).toEqual([postponed]);
    expect(component.patientName('patient-1')).toBe('Alex Patient');
    expect(component.isToday(postponed)).toBe(true);
  });

  it('filters by service, status and date', () => {
    component.selectedServiceType = 'CONSULTATION';
    component.selectedStatus = 'POSTPONED';
    component.selectedDate = today;
    component.loadReminders();
    expect(reservationApi.listReminders).toHaveBeenLastCalledWith({
      serviceType: 'CONSULTATION',
      status: 'POSTPONED',
      date: today,
    });
  });

  it('highlights today and shows previous and new dates for postponed reservations', () => {
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Aujourd’hui');
    expect(text).toContain('Reportée depuis');
    expect(text).toContain('Reportée');
  });

  it('shows an empty state when there are no reminders', () => {
    reservationApi.listReminders.mockReturnValue(of({ items: [] }));
    component.loadReminders();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Aucun rappel pour cette sélection');
  });

  it('shows an error state when the reminders request fails', () => {
    reservationApi.listReminders.mockReturnValue(throwError(() => new Error('offline')));
    component.loadReminders();
    fixture.detectChanges();
    expect(component.isLoading()).toBe(false);
    expect(component.errorMessage()).toContain('Impossible de charger les rappels');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Impossible de charger les rappels',
    );
  });
});
