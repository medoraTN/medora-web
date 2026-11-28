import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../config/api.config';
import { TrackingItem } from '../models/tracking';
import { TrackingApi } from './tracking-api';

describe('TrackingApi', () => {
  let service: TrackingApi;
  let http: HttpTestingController;
  const item: TrackingItem = {
    id: 'stay-1',
    kind: 'ICU',
    patientId: 'patient-1',
    location: 'ICU-01',
    status: 'WATCH',
    lastComment: 'Suivi',
    occurredAt: '2030-01-01T10:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(TrackingApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists tracking items with service, status and date filters', () => {
    let result: TrackingItem[] | undefined;
    service.list({ service: 'ICU', status: 'WATCH', date: '2030-01-01' }).subscribe(({ items }) => {
      result = items;
    });
    const request = http.expectOne(
      `${API_BASE_URL}/tracking?service=ICU&status=WATCH&date=2030-01-01`,
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items: [item] });
    expect(result).toEqual([item]);
  });
});
