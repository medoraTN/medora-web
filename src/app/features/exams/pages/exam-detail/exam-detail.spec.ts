import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PatientApi } from '../../../../core/services/patient-api';
import { ExamApi } from '../../../../core/services/exam-api';
import { Auth } from '../../../../core/services/auth';
import { ExamDetail } from './exam-detail';

describe('ExamDetail', () => {
  let fixture: ComponentFixture<ExamDetail>;
  let examApi: {
    getById: ReturnType<typeof vi.fn>;
    addComment: ReturnType<typeof vi.fn>;
  };

  const examRequest = {
    id: 'exam-1',
    patientId: 'patient-1',
    type: 'BIOLOGY' as const,
    description: 'NFS',
    requestedAt: '2030-01-15T10:00:00.000Z',
    priority: 'ROUTINE' as const,
    status: 'RESULT_AVAILABLE' as const,
    resultNote: 'Normal',
    resultLink: 'https://example.com/result.pdf',
    scheduledAt: null,
    createdById: 'user-1',
    createdAt: '2030-01-15T10:00:00.000Z',
    updatedAt: '2030-01-15T10:00:00.000Z',
    comments: [] as const,
  };

  beforeEach(async () => {
    examApi = {
      getById: vi.fn().mockReturnValue(of({ examRequest })),
      addComment: vi.fn().mockReturnValue(
        of({
          comment: {
            id: 'c-1',
            examRequestId: 'exam-1',
            content: 'Vu',
            authorId: 'user-1',
            author: { id: 'user-1', firstName: 'Sam', lastName: 'Staff' },
            createdAt: '2030-01-16T10:00:00.000Z',
          },
        }),
      ),
    };
    await TestBed.configureTestingModule({
      imports: [ExamDetail],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => 'exam-1' } } } },
        {
          provide: PatientApi,
          useValue: {
            getById: () =>
              of({
                patient: {
                  id: 'patient-1',
                  firstName: 'Alex',
                  lastName: 'Patient',
                  recordNumber: 'D-1',
                },
              }),
          },
        },
        { provide: ExamApi, useValue: examApi },
        { provide: Auth, useValue: { user: () => ({ role: 'MEDICAL' }) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ExamDetail);
    fixture.detectChanges();
  });

  it('loads exam detail and patient', () => {
    const component = fixture.componentInstance;
    expect(examApi.getById).toHaveBeenCalledWith('exam-1');
    expect(component.exam()?.resultNote).toBe('Normal');
    expect(component.patientName()).toBe('Alex Patient');
  });

  it('posts a comment when allowed', () => {
    const component = fixture.componentInstance;
    component.commentContent = 'À surveiller';
    component.submitComment();
    expect(examApi.addComment).toHaveBeenCalledWith('exam-1', { content: 'À surveiller' });
    expect(component.exam()?.comments.length).toBe(1);
  });
});