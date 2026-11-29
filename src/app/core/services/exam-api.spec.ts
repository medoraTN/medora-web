import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../config/api.config';
import { ExamRequest } from '../models/exam-request';
import { ExamApi } from './exam-api';

describe('ExamApi', () => {
  let service: ExamApi;
  let http: HttpTestingController;
  const exam: ExamRequest = {
    id: 'exam-1',
    patientId: 'patient-1',
    type: 'BIOLOGY',
    description: 'NFS',
    requestedAt: '2030-01-15T10:00:00.000Z',
    priority: 'ROUTINE',
    status: 'REQUESTED',
    resultNote: null,
    resultLink: null,
    scheduledAt: null,
    createdById: 'user-1',
    createdAt: '2030-01-15T10:00:00.000Z',
    updatedAt: '2030-01-15T10:00:00.000Z',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ExamApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lists exams with bucket and patient filters', () => {
    let result: ExamRequest[] | undefined;
    service.list({ bucket: 'pending', patientId: 'patient-1' }).subscribe(({ items }) => {
      result = items;
    });

    const request = http.expectOne(
      `${API_BASE_URL}/exams?patientId=patient-1&bucket=pending`,
    );
    expect(request.request.method).toBe('GET');
    request.flush({ items: [exam] });
    expect(result).toEqual([exam]);
  });

  it('loads patient exam history', () => {
    service.listByPatient('patient/1').subscribe();
    const request = http.expectOne(`${API_BASE_URL}/exams/patient/patient%2F1`);
    expect(request.request.method).toBe('GET');
    request.flush({ items: [exam] });
  });

  it('creates an exam request', () => {
    const payload = {
      patientId: 'patient-1',
      type: 'BIOLOGY' as const,
      description: 'NFS',
      priority: 'URGENT' as const,
    };
    service.create(payload).subscribe();
    const request = http.expectOne(`${API_BASE_URL}/exams`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(payload);
    request.flush({ examRequest: exam });
  });

  it('loads an exam detail and adds a comment', () => {
    service.getById('exam/1').subscribe();
    const detail = http.expectOne(`${API_BASE_URL}/exams/exam%2F1`);
    expect(detail.request.method).toBe('GET');
    detail.flush({ examRequest: { ...exam, comments: [] } });

    service.addComment('exam/1', { content: 'À revoir' }).subscribe();
    const comment = http.expectOne(`${API_BASE_URL}/exams/exam%2F1/comments`);
    expect(comment.request.method).toBe('POST');
    expect(comment.request.body).toEqual({ content: 'À revoir' });
    comment.flush({
      comment: {
        id: 'comment-1',
        examRequestId: 'exam/1',
        content: 'À revoir',
        authorId: 'user-1',
        author: { id: 'user-1', firstName: 'Sam', lastName: 'Staff' },
        createdAt: '2030-01-15T12:00:00.000Z',
      },
    });
  });

  it('marks a result and cancels by encoded ID', () => {
    service.markResult('exam/1', { resultNote: 'OK' }).subscribe();
    const mark = http.expectOne(`${API_BASE_URL}/exams/exam%2F1/result`);
    expect(mark.request.method).toBe('POST');
    expect(mark.request.body).toEqual({ resultNote: 'OK' });
    mark.flush({ examRequest: { ...exam, status: 'RESULT_AVAILABLE' } });

    service.cancel('exam/1').subscribe();
    const cancel = http.expectOne(`${API_BASE_URL}/exams/exam%2F1`);
    expect(cancel.request.method).toBe('DELETE');
    cancel.flush({ examRequest: { ...exam, status: 'CANCELLED' } });
  });
});
