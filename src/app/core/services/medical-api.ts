import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import {
  AddClinicalNotePayload,
  ClinicalNoteResponse,
  MedicalRecordResponse,
  UpdateMedicalRecordPayload,
} from '../models/medical-record';

@Injectable({ providedIn: 'root' })
export class MedicalApi {
  constructor(private readonly http: HttpClient) {}

  get(patientId: string): Observable<MedicalRecordResponse> {
    return this.http.get<MedicalRecordResponse>(
      `${API_BASE_URL}/patients/${encodeURIComponent(patientId)}/medical-record`,
    );
  }

  update(patientId: string, payload: UpdateMedicalRecordPayload): Observable<MedicalRecordResponse> {
    return this.http.patch<MedicalRecordResponse>(
      `${API_BASE_URL}/patients/${encodeURIComponent(patientId)}/medical-record`,
      payload,
    );
  }

  addNote(patientId: string, payload: AddClinicalNotePayload): Observable<ClinicalNoteResponse> {
    return this.http.post<ClinicalNoteResponse>(
      `${API_BASE_URL}/patients/${encodeURIComponent(patientId)}/medical-record/notes`,
      payload,
    );
  }
}