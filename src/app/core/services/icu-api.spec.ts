import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../config/api.config';
import { IcuStay } from '../models/icu';
import { IcuApi } from './icu-api';

describe('IcuApi', () => {
  let service: IcuApi;
  let http: HttpTestingController;
  const stay: IcuStay = {
    id: 'stay-1',
    patientId: 'patient-1',
    bedId: 'bed-1',
    condition: 'WATCH',
    internalNotes: 'Surveillance',
    admittedAt: '2030-01-01T10:00:00.000Z',
    dischargedAt: null,
    admittedById: 'user-1',
    dischargedById: null,
    createdAt: '2030-01-01T10:00:00.000Z',
    updatedAt: '2030-01-01T10:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(IcuApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists active ICU stays', () => {
    service.list({ activeOnly: true }).subscribe(({ items }) => {
      expect(items).toEqual([stay]);
    });
    const request = http.expectOne(`${API_BASE_URL}/icu/stays?activeOnly=true`);
    expect(request.request.method).toBe('GET');
    request.flush({ items: [stay] });
  });

  it('admits, updates and discharges through contract paths', () => {
    service
      .admit({ patientId: 'patient-1', bedId: 'bed-1', condition: 'WATCH' })
      .subscribe();
    const admit = http.expectOne(`${API_BASE_URL}/icu/stays`);
    expect(admit.request.method).toBe('POST');
    admit.flush({ stay });

    service.updateCondition('stay/1', { condition: 'CRITICAL' }).subscribe();
    const condition = http.expectOne(`${API_BASE_URL}/icu/stays/stay%2F1/condition`);
    expect(condition.request.method).toBe('PATCH');
    condition.flush({ stay: { ...stay, condition: 'CRITICAL' } });

    service.updateNotes('stay-1', { internalNotes: 'Note' }).subscribe();
    const notes = http.expectOne(`${API_BASE_URL}/icu/stays/stay-1/notes`);
    expect(notes.request.method).toBe('PATCH');
    notes.flush({ stay: { ...stay, internalNotes: 'Note' } });

    service.discharge('stay-1').subscribe();
    const discharge = http.expectOne(`${API_BASE_URL}/icu/stays/stay-1/discharge`);
    expect(discharge.request.method).toBe('POST');
    discharge.flush({ stay: { ...stay, dischargedAt: '2030-01-02T10:00:00.000Z' } });

    service.history('stay-1').subscribe();
    const history = http.expectOne(`${API_BASE_URL}/icu/stays/stay-1/history`);
    expect(history.request.method).toBe('GET');
    history.flush({ items: [] });
  });
});
