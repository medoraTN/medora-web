import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PatientApi } from '../../../../core/services/patient-api';
import { ExamApi } from '../../../../core/services/exam-api';
import { Auth } from '../../../../core/services/auth';
import { ExamResultsList } from './exam-results-list';

describe('ExamResultsList', () => {
  let fixture: ComponentFixture<ExamResultsList>;
  let examApi: { list: ReturnType<typeof vi.fn> };

  const exam = {
    id: 'exam-1',
    patientId: 'patient-1',
    type: 'BIOLOGY' as const,
    description: 'NFS',
    requestedAt: '2030-01-15T10:00:00.000Z',
    priority: 'ROUTINE' as const,
    status: 'RESULT_AVAILABLE' as const,
    resultNote: 'Normal',
    resultLink: null,
    scheduledAt: null,
    createdById: 'user-1',
    createdAt: '2030-01-15T10:00:00.000Z',
    updatedAt: '2030-01-15T10:00:00.000Z',
  };

  beforeEach(async () => {
    examApi = { list: vi.fn().mockReturnValue(of({ items: [exam] })) };
    await TestBed.configureTestingModule({
      imports: [ExamResultsList],
      providers: [
        provideRouter([]),
        {
          provide: PatientApi,
          useValue: {
            list: () =>
              of({
                items: [
                  {
                    id: 'patient-1',
                    firstName: 'Alex',
                    lastName: 'Patient',
                    recordNumber: 'D-1',
                  },
                ],
              }),
          },
        },
        { provide: ExamApi, useValue: examApi },
        { provide: Auth, useValue: { user: () => ({ role: 'SUPERVISOR' }) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ExamResultsList);
    fixture.detectChanges();
  });

  it('loads available results by default', () => {
    expect(examApi.list).toHaveBeenCalledWith({ bucket: 'available' });
  });

  it('switches to all exams with status filter', () => {
    examApi.list.mockClear();
    const component = fixture.componentInstance;
    component.showAllExams = true;
    component.selectedStatus = 'IN_PROGRESS';
    component.loadExams();
    expect(examApi.list).toHaveBeenCalledWith({ status: 'IN_PROGRESS' });
  });
});