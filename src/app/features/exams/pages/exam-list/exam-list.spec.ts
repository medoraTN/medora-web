import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PatientApi } from '../../../../core/services/patient-api';
import { ExamApi } from '../../../../core/services/exam-api';
import { Auth } from '../../../../core/services/auth';
import { ExamList } from './exam-list';

describe('ExamList', () => {
  let fixture: ComponentFixture<ExamList>;
  let component: ExamList;
  let patientApi: { list: ReturnType<typeof vi.fn> };
  let examApi: {
    list: ReturnType<typeof vi.fn>;
    listByPatient: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
    markResult: ReturnType<typeof vi.fn>;
  };

  const exam = {
    id: 'exam-1',
    patientId: 'patient-1',
    type: 'BIOLOGY' as const,
    description: 'NFS',
    requestedAt: '2030-01-15T10:00:00.000Z',
    priority: 'ROUTINE' as const,
    status: 'REQUESTED' as const,
    resultNote: null,
    resultLink: null,
    scheduledAt: null,
    createdById: 'user-1',
    createdAt: '2030-01-15T10:00:00.000Z',
    updatedAt: '2030-01-15T10:00:00.000Z',
  };
  const patient = {
    id: 'patient-1',
    recordNumber: 'D-1001',
    firstName: 'Alex',
    lastName: 'Patient',
  };

  beforeEach(async () => {
    patientApi = { list: vi.fn().mockReturnValue(of({ items: [patient], pagination: {} })) };
    examApi = {
      list: vi.fn().mockReturnValue(of({ items: [exam] })),
      listByPatient: vi.fn().mockReturnValue(of({ items: [exam] })),
      cancel: vi.fn().mockReturnValue(of({ examRequest: { ...exam, status: 'CANCELLED' } })),
      markResult: vi
        .fn()
        .mockReturnValue(of({ examRequest: { ...exam, status: 'RESULT_AVAILABLE' } })),
    };
    await TestBed.configureTestingModule({
      imports: [ExamList],
      providers: [
        provideRouter([]),
        { provide: PatientApi, useValue: patientApi },
        { provide: ExamApi, useValue: examApi },
        { provide: Auth, useValue: { user: () => ({ role: 'MEDICAL' }) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(ExamList);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads the today bucket by default', () => {
    expect(examApi.list).toHaveBeenCalledWith({ bucket: 'today' });
    expect(component.patientName('patient-1')).toBe('Alex Patient');
    expect(component.exams()).toEqual([exam]);
  });

  it('switches buckets and loads patient history', () => {
    component.selectBucket('pending');
    expect(examApi.list).toHaveBeenLastCalledWith({ bucket: 'pending' });

    component.selectedPatientId = 'patient-1';
    component.loadExams();
    expect(examApi.listByPatient).toHaveBeenCalledWith('patient-1');
  });

  it('cancels after confirmation', () => {
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    component.cancelExam(exam);
    expect(examApi.cancel).toHaveBeenCalledWith('exam-1');
  });

  it('marks a result with note or link', () => {
    component.openResultForm(exam);
    component.resultNote = 'RAS';
    component.saveResult();
    expect(examApi.markResult).toHaveBeenCalledWith('exam-1', {
      resultNote: 'RAS',
      resultLink: null,
    });
  });
});
