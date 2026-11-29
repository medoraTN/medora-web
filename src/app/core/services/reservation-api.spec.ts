import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../config/api.config';
import { Reservation } from '../models/reservation';
import { ReservationApi } from './reservation-api';

describe('ReservationApi', () => {
  let service: ReservationApi;
  let http: HttpTestingController;
  const reservation: Reservation = {
    id: 'reservation-1',
    patientId: 'patient-1',
    serviceType: 'IMAGING',
    service: 'Imagerie',
    practitioner: null,
    examination: 'Radiographie',
    roomId: null,
    scheduledAt: '2030-06-01T09:00:00.000Z',
    durationMinutes: 30,
    status: 'PENDING',
    cancelReason: null,
    previousScheduledAt: null,
    createdAt: '2030-01-01T10:00:00.000Z',
    updatedAt: '2030-01-01T10:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReservationApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists reservations with day, week and service filters', () => {
    let result: Reservation[] | undefined;
    service
      .list({
        dateFrom: '2030-06-01',
        dateTo: '2030-06-07',
        status: 'PENDING',
        serviceType: 'IMAGING',
      })
      .subscribe(({ items }) => {
        result = items;
      });

    const request = http.expectOne(
      `${API_BASE_URL}/reservations?dateFrom=2030-06-01&dateTo=2030-06-07&status=PENDING&serviceType=IMAGING`,
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items: [reservation] });
    expect(result).toEqual([reservation]);
  });

  it('lists upcoming reservation reminders', () => {
    service.listReminders({ serviceType: 'CONSULTATION', status: 'PENDING' }).subscribe();
    const request = http.expectOne(
      `${API_BASE_URL}/reservations/reminders?status=PENDING&serviceType=CONSULTATION`,
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items: [reservation] });
  });

  it('lists available slots', () => {
    service
      .listSlots({ date: '2030-06-01', serviceType: 'CONSULTATION', durationMinutes: 30 })
      .subscribe();
    const request = http.expectOne(
      `${API_BASE_URL}/reservations/slots?date=2030-06-01&serviceType=CONSULTATION&durationMinutes=30`,
    );
    expect(request.request.method).toBe('GET');
    request.flush({
      items: [{ start: '2030-06-01T08:00:00.000Z', end: '2030-06-01T08:30:00.000Z', available: true }],
    });
  });

  it('creates a reservation with the contract payload', () => {
    const payload = {
      patientId: 'patient-1',
      serviceType: 'IMAGING' as const,
      service: 'Imagerie',
      practitioner: null,
      examination: 'Radiographie',
      roomId: null,
      scheduledAt: reservation.scheduledAt,
      durationMinutes: 30,
    };
    service.create(payload).subscribe();

    const request = http.expectOne(`${API_BASE_URL}/reservations`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush({ reservation });
  });

  it('reschedules and cancels with an optional reason', () => {
    service
      .reschedule('reservation/1', { scheduledAt: '2030-06-01T14:00:00.000Z' })
      .subscribe();
    const reschedule = http.expectOne(`${API_BASE_URL}/reservations/reservation%2F1/reschedule`);
    expect(reschedule.request.method).toBe('POST');
    reschedule.flush({ reservation });

    service.cancel('reservation-1', 'Absent').subscribe();
    const cancel = http.expectOne(`${API_BASE_URL}/reservations/reservation-1`);
    expect(cancel.request.method).toBe('DELETE');
    expect(cancel.request.body).toEqual({ reason: 'Absent' });
    cancel.flush({ reservation: { ...reservation, status: 'CANCELLED' } });
  });

  it('loads reservation history', () => {
    service.history('reservation-1').subscribe();
    const request = http.expectOne(`${API_BASE_URL}/reservations/reservation-1/history`);
    expect(request.request.method).toBe('GET');
    request.flush({ items: [] });
  });
});
