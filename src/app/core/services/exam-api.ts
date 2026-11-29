import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import {
  AddExamResultCommentPayload,
  CreateExamRequestPayload,
  ExamRequestDetailResponse,
  ExamRequestListResponse,
  ExamRequestQuery,
  ExamRequestResponse,
  ExamResultCommentResponse,
  MarkExamResultPayload,
  UpdateExamRequestPayload,
} from '../models/exam-request';

@Injectable({ providedIn: 'root' })
export class ExamApi {
  constructor(private readonly http: HttpClient) {}

  list(query: ExamRequestQuery = {}): Observable<ExamRequestListResponse> {
    let params = new HttpParams();
    if (query.date) params = params.set('date', query.date);
    if (query.status) params = params.set('status', query.status);
    if (query.patientId) params = params.set('patientId', query.patientId);
    if (query.type) params = params.set('type', query.type);
    if (query.priority) params = params.set('priority', query.priority);
    if (query.bucket) params = params.set('bucket', query.bucket);
    return this.http.get<ExamRequestListResponse>(`${API_BASE_URL}/exams`, { params });
  }

  listByPatient(patientId: string): Observable<ExamRequestListResponse> {
    return this.http.get<ExamRequestListResponse>(
      `${API_BASE_URL}/exams/patient/${encodeURIComponent(patientId)}`,
    );
  }

  getById(id: string): Observable<ExamRequestDetailResponse> {
    return this.http.get<ExamRequestDetailResponse>(
      `${API_BASE_URL}/exams/${encodeURIComponent(id)}`,
    );
  }

  create(payload: CreateExamRequestPayload): Observable<ExamRequestResponse> {
    return this.http.post<ExamRequestResponse>(`${API_BASE_URL}/exams`, payload);
  }

  update(id: string, payload: UpdateExamRequestPayload): Observable<ExamRequestResponse> {
    return this.http.patch<ExamRequestResponse>(
      `${API_BASE_URL}/exams/${encodeURIComponent(id)}`,
      payload,
    );
  }

  markResult(id: string, payload: MarkExamResultPayload): Observable<ExamRequestResponse> {
    return this.http.post<ExamRequestResponse>(
      `${API_BASE_URL}/exams/${encodeURIComponent(id)}/result`,
      payload,
    );
  }

  cancel(id: string): Observable<ExamRequestResponse> {
    return this.http.delete<ExamRequestResponse>(
      `${API_BASE_URL}/exams/${encodeURIComponent(id)}`,
    );
  }

  addComment(
    id: string,
    payload: AddExamResultCommentPayload,
  ): Observable<ExamResultCommentResponse> {
    return this.http.post<ExamResultCommentResponse>(
      `${API_BASE_URL}/exams/${encodeURIComponent(id)}/comments`,
      payload,
    );
  }
}
