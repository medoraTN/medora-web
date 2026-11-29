import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../config/api.config';
import { MedicalApi } from './medical-api';

describe('MedicalApi', () => {
  let service: MedicalApi;
  let http: HttpTestingController;

  const medicalRecord = {
    id: 'record-1',
    patientId: 'patient/1',
    admissionReason: 'Fièvre',
    allergies: null,
    essentialHistory: null,
    diagnosis: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    updatedAt: '2026-01-01T10:00:00.000Z',
    notes: [],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(MedicalApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('fetches, updates and appends a clinical note for a patient', () => {
    service.get('patient/1').subscribe();
    const get = http.expectOne(`${API_BASE_URL}/patients/patient%2F1/medical-record`);
    expect(get.request.method).toBe('GET');
    get.flush({ medicalRecord });

    service
      .update('patient-1', { allergies: 'Pénicilline', diagnosis: 'Bronchite' })
      .subscribe();
    const update = http.expectOne(`${API_BASE_URL}/patients/patient-1/medical-record`);
    expect(update.request.method).toBe('PATCH');
    expect(update.request.body).toEqual({ allergies: 'Pénicilline', diagnosis: 'Bronchite' });
    update.flush({ medicalRecord: { ...medicalRecord, patientId: 'patient-1', allergies: 'Pénicilline' } });

    const note = {
      id: 'note-1',
      medicalRecordId: 'record-1',
      content: 'Suivi stable.',
      authorId: 'user-1',
      author: { id: 'user-1', firstName: 'Sam', lastName: 'Staff' },
      createdAt: '2026-01-02T10:00:00.000Z',
    };
    service.addNote('patient-1', { content: 'Suivi stable.' }).subscribe();
    const create = http.expectOne(`${API_BASE_URL}/patients/patient-1/medical-record/notes`);
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual({ content: 'Suivi stable.' });
    create.flush({ note });
  });
});