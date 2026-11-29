import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { API_BASE_URL } from '../config/api.config';
import { InterventionApi } from './intervention-api';

describe('InterventionApi', () => {
  let api: InterventionApi;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(InterventionApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('lists interventions using day, room, and status filters', () => {
    api.list({ date: '2030-06-01', operatingRoomId: 'room-1', status: 'PLANNED' }).subscribe();
    const request = http.expectOne(
      `${API_BASE_URL}/interventions?date=2030-06-01&operatingRoomId=room-1&status=PLANNED`,
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items: [] });
  });
  it('creates and cancels interventions through the contract routes', () => {
    const payload = {
      patientId: 'patient-1',
      operatingRoomId: 'room-1',
      surgeon: 'Dr Example',
      scheduledAt: '2030-06-01T09:00:00.000Z',
      durationMinutes: 60,
    };
    api.create(payload).subscribe();
    const create = http.expectOne(`${API_BASE_URL}/interventions`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual(payload);
    create.flush({ intervention: { id: 'intervention-1', ...payload, status: 'PLANNED' } });

    api.cancel('intervention/1').subscribe();
    const cancel = http.expectOne(`${API_BASE_URL}/interventions/intervention%2F1`);
    expect(cancel.request.method).toBe('DELETE');
    cancel.flush({ intervention: { id: 'intervention/1', ...payload, status: 'CANCELLED' } });
  });
  it('loads intervention history by encoded ID', () => {
    api.history('intervention/1').subscribe();
    const request = http.expectOne(`${API_BASE_URL}/interventions/intervention%2F1/history`);
    expect(request.request.method).toBe('GET');
    request.flush({ items: [] });
  });
});
