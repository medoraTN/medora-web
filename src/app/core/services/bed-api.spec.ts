import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../config/api.config';
import { Bed, Unit } from '../models/bed';
import { BedApi } from './bed-api';

describe('BedApi', () => {
  let service: BedApi;
  let http: HttpTestingController;

  const unit: Unit = {
    id: 'unit-1',
    name: 'Urgence Centrale',
    kind: 'EMERGENCY',
    createdAt: '2030-01-01T10:00:00.000Z',
    updatedAt: '2030-01-01T10:00:00.000Z',
  };

  const bed: Bed = {
    id: 'bed-1',
    unitId: 'unit-1',
    code: 'U-01',
    type: 'STANDARD',
    status: 'FREE',
    currentPatientId: null,
    createdAt: '2030-01-01T10:00:00.000Z',
    updatedAt: '2030-01-01T10:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(BedApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists units and filtered beds', () => {
    service.listUnits().subscribe();
    const unitsRequest = http.expectOne(`${API_BASE_URL}/units`);
    expect(unitsRequest.request.method).toBe('GET');
    unitsRequest.flush({ items: [unit] });

    service.listBeds({ status: 'FREE', unitKind: 'EMERGENCY' }).subscribe();
    const bedsRequest = http.expectOne(
      `${API_BASE_URL}/beds?status=FREE&unitKind=EMERGENCY`,
    );
    expect(bedsRequest.request.method).toBe('GET');
    bedsRequest.flush({ items: [bed] });
  });

  it('creates units and beds with contract payloads', () => {
    service.createUnit({ name: 'Urgence Centrale', kind: 'EMERGENCY' }).subscribe();
    const unitRequest = http.expectOne(`${API_BASE_URL}/units`);
    expect(unitRequest.request.method).toBe('POST');
    expect(unitRequest.request.body).toEqual({ name: 'Urgence Centrale', kind: 'EMERGENCY' });
    unitRequest.flush({ unit });

    service.createBed({ unitId: 'unit-1', code: 'U-01', type: 'STANDARD' }).subscribe();
    const bedRequest = http.expectOne(`${API_BASE_URL}/beds`);
    expect(bedRequest.request.method).toBe('POST');
    expect(bedRequest.request.body).toEqual({
      unitId: 'unit-1',
      code: 'U-01',
      type: 'STANDARD',
    });
    bedRequest.flush({ bed });
  });

  it('assigns, transfers, releases and loads history by encoded id', () => {
    service.assign('bed/1', { patientId: 'patient-1' }).subscribe();
    const assignRequest = http.expectOne(`${API_BASE_URL}/beds/bed%2F1/assign`);
    expect(assignRequest.request.method).toBe('POST');
    expect(assignRequest.request.body).toEqual({ patientId: 'patient-1' });
    assignRequest.flush({ bed: { ...bed, status: 'OCCUPIED', currentPatientId: 'patient-1' } });

    service.transfer('bed/1', { toBedId: 'bed-2' }).subscribe();
    const transferRequest = http.expectOne(`${API_BASE_URL}/beds/bed%2F1/transfer`);
    expect(transferRequest.request.method).toBe('POST');
    expect(transferRequest.request.body).toEqual({ toBedId: 'bed-2' });
    transferRequest.flush({ from: bed, to: { ...bed, id: 'bed-2', status: 'OCCUPIED' } });

    service.release('bed-2').subscribe();
    const releaseRequest = http.expectOne(`${API_BASE_URL}/beds/bed-2/release`);
    expect(releaseRequest.request.method).toBe('POST');
    releaseRequest.flush({ bed });

    service.history('bed-2').subscribe();
    const historyRequest = http.expectOne(`${API_BASE_URL}/beds/bed-2/history`);
    expect(historyRequest.request.method).toBe('GET');
    historyRequest.flush({ items: [] });
  });
});
