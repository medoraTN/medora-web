import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PatientApi } from '../../../../core/services/patient-api';
import { ExamApi } from '../../../../core/services/exam-api';
import { Auth } from '../../../../core/services/auth';
import { ExamForm } from './exam-form';

describe('ExamForm', () => {
  let fixture: ComponentFixture<ExamForm>;
  let component: ExamForm;
  let examApi: { create: ReturnType<typeof vi.fn>; list: ReturnType<typeof vi.fn> };
  let router: Router;

  beforeEach(async () => {
    examApi = {
      create: vi.fn().mockReturnValue(of({ examRequest: { id: 'exam-1' } })),
      list: vi.fn().mockReturnValue(of({ items: [] })),
    };
    await TestBed.configureTestingModule({
      imports: [ExamForm],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: { get: () => null } } } },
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
        { provide: Auth, useValue: { user: () => ({ role: 'MEDICAL' }) } },
      ],
    }).compileComponents();
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture = TestBed.createComponent(ExamForm);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('creates an exam request and returns to the list', () => {
    component.patientId = 'patient-1';
    component.type = 'BIOLOGY';
    component.description = 'NFS';
    component.priority = 'URGENT';
    component.save();

    expect(examApi.create).toHaveBeenCalledWith({
      patientId: 'patient-1',
      type: 'BIOLOGY',
      description: 'NFS',
      priority: 'URGENT',
      scheduledAt: null,
    });
    expect(router.navigate).toHaveBeenCalledWith(['/exams']);
  });
});
