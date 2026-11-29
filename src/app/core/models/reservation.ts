export const RESERVATION_SERVICE_TYPES = [
  'CONSULTATION',
  'EXAM',
  'LAB',
  'IMAGING',
  'OR',
] as const;

export type ReservationServiceType = (typeof RESERVATION_SERVICE_TYPES)[number];

export const RESERVATION_SERVICE_TYPE_LABELS: Record<ReservationServiceType, string> = {
  CONSULTATION: 'Consultation',
  EXAM: 'Examen',
  LAB: 'Laboratoire',
  IMAGING: 'Imagerie',
  OR: 'Bloc',
};

export const RESERVATION_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
  'POSTPONED',
] as const;

export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  IN_PROGRESS: 'En cours',
  COMPLETED: 'Terminée',
  CANCELLED: 'Annulée',
  POSTPONED: 'Reportée',
};

export const RESERVATION_HISTORY_ACTIONS = [
  'CREATED',
  'UPDATED',
  'RESCHEDULED',
  'STATUS_CHANGED',
  'CANCELLED',
] as const;

export type ReservationHistoryAction = (typeof RESERVATION_HISTORY_ACTIONS)[number];

export const RESERVATION_HISTORY_ACTION_LABELS: Record<ReservationHistoryAction, string> = {
  CREATED: 'Création',
  UPDATED: 'Modification',
  RESCHEDULED: 'Report',
  STATUS_CHANGED: 'Changement de statut',
  CANCELLED: 'Annulation',
};

export interface Reservation {
  id: string;
  patientId: string;
  serviceType: ReservationServiceType;
  service: string;
  practitioner: string | null;
  examination: string | null;
  roomId: string | null;
  scheduledAt: string;
  durationMinutes: number;
  status: ReservationStatus;
  cancelReason: string | null;
  previousScheduledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReservationHistory {
  id: string;
  reservationId: string;
  action: ReservationHistoryAction;
  snapshot: unknown;
  actorUserId: string;
  createdAt: string;
}

export interface ReservationSlot {
  start: string;
  end: string;
  available: boolean;
}

export interface ReservationListResponse {
  items: Reservation[];
}

export interface ReservationResponse {
  reservation: Reservation;
}

export interface ReservationHistoryResponse {
  items: ReservationHistory[];
}

export interface ReservationSlotsResponse {
  items: ReservationSlot[];
}

export interface ReservationQuery {
  date?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: ReservationStatus;
  serviceType?: ReservationServiceType;
  patientId?: string;
  roomId?: string;
}

/** Active reminder statuses — cancelled never appears in rappels. */
export const RESERVATION_REMINDER_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'POSTPONED',
] as const;

export type ReservationReminderStatus = (typeof RESERVATION_REMINDER_STATUSES)[number];

export interface ReservationReminderQuery {
  date?: string;
  status?: ReservationReminderStatus;
  serviceType?: ReservationServiceType;
}

export interface ReservationSlotQuery {
  date: string;
  serviceType: ReservationServiceType;
  durationMinutes: number;
  roomId?: string;
  excludeReservationId?: string;
}

export interface CreateReservationPayload {
  patientId: string;
  serviceType: ReservationServiceType;
  service?: string;
  practitioner?: string | null;
  examination?: string | null;
  roomId?: string | null;
  scheduledAt: string;
  durationMinutes: number;
}

export type UpdateReservationPayload = Partial<Omit<CreateReservationPayload, 'patientId'>> & {
  status?: ReservationStatus;
};

export interface RescheduleReservationPayload {
  scheduledAt: string;
  durationMinutes?: number;
  roomId?: string | null;
}
