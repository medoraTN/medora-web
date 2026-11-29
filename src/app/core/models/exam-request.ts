export const EXAM_TYPES = [
  'BIOLOGY',
  'RADIOLOGY',
  'ULTRASOUND',
  'CT',
  'MRI',
  'OTHER',
] as const;

export type ExamType = (typeof EXAM_TYPES)[number];

export const EXAM_TYPE_LABELS: Record<ExamType, string> = {
  BIOLOGY: 'Biologie',
  RADIOLOGY: 'Radiologie',
  ULTRASOUND: 'Échographie',
  CT: 'Scanner',
  MRI: 'IRM',
  OTHER: 'Autre',
};

export const EXAM_PRIORITIES = ['ROUTINE', 'URGENT', 'STAT'] as const;
export type ExamPriority = (typeof EXAM_PRIORITIES)[number];

export const EXAM_PRIORITY_LABELS: Record<ExamPriority, string> = {
  ROUTINE: 'Routine',
  URGENT: 'Urgent',
  STAT: 'Stat',
};

export const EXAM_STATUSES = [
  'REQUESTED',
  'SCHEDULED',
  'IN_PROGRESS',
  'RESULT_AVAILABLE',
  'CANCELLED',
] as const;

export type ExamStatus = (typeof EXAM_STATUSES)[number];

export const EXAM_STATUS_LABELS: Record<ExamStatus, string> = {
  REQUESTED: 'Demandée',
  SCHEDULED: 'Programmée',
  IN_PROGRESS: 'En cours',
  RESULT_AVAILABLE: 'Résultat disponible',
  CANCELLED: 'Annulée',
};

export const EXAM_BUCKETS = ['today', 'pending', 'available'] as const;
export type ExamListBucket = (typeof EXAM_BUCKETS)[number];

export const EXAM_BUCKET_LABELS: Record<ExamListBucket, string> = {
  today: 'Du jour',
  pending: 'En attente',
  available: 'Disponibles',
};

export interface ExamRequest {
  id: string;
  patientId: string;
  type: ExamType;
  description: string;
  requestedAt: string;
  priority: ExamPriority;
  status: ExamStatus;
  resultNote: string | null;
  resultLink: string | null;
  scheduledAt: string | null;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExamRequestListResponse {
  items: ExamRequest[];
}

export interface ExamRequestResponse {
  examRequest: ExamRequest;
}

export interface ExamRequestQuery {
  date?: string;
  status?: ExamStatus;
  patientId?: string;
  type?: ExamType;
  priority?: ExamPriority;
  bucket?: ExamListBucket;
}

export interface CreateExamRequestPayload {
  patientId: string;
  type: ExamType;
  description: string;
  priority?: ExamPriority;
  requestedAt?: string;
  scheduledAt?: string | null;
}

export type UpdateExamRequestPayload = Partial<Omit<CreateExamRequestPayload, 'patientId'>> & {
  status?: ExamStatus;
  resultNote?: string | null;
  resultLink?: string | null;
};

export interface MarkExamResultPayload {
  resultNote?: string | null;
  resultLink?: string | null;
}

export interface ExamResultCommentAuthor {
  id: string;
  firstName: string;
  lastName: string;
}

export interface ExamResultComment {
  id: string;
  examRequestId: string;
  content: string;
  authorId: string;
  author: ExamResultCommentAuthor;
  createdAt: string;
}

export interface ExamRequestDetail extends ExamRequest {
  comments: ExamResultComment[];
}

export interface ExamRequestDetailResponse {
  examRequest: ExamRequestDetail;
}

export interface AddExamResultCommentPayload {
  content: string;
}

export interface ExamResultCommentResponse {
  comment: ExamResultComment;
}
