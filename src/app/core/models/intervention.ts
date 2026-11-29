export const OPERATING_ROOM_STATUSES = [
  'AVAILABLE',
  'OCCUPIED',
  'PREPARING',
  'CLEANING',
  'MAINTENANCE',
] as const;
export type OperatingRoomStatus = (typeof OPERATING_ROOM_STATUSES)[number];
export const OPERATING_ROOM_STATUS_LABELS: Record<OperatingRoomStatus, string> = {
  AVAILABLE: 'Disponible',
  OCCUPIED: 'Occupée',
  PREPARING: 'En préparation',
  CLEANING: 'En nettoyage',
  MAINTENANCE: 'Maintenance',
};

export const INTERVENTION_STATUSES = ['PLANNED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const;
export type InterventionStatus = (typeof INTERVENTION_STATUSES)[number];
export const INTERVENTION_STATUS_LABELS: Record<InterventionStatus, string> = {
  PLANNED: 'Planifiée',
  IN_PROGRESS: 'En cours',
  COMPLETED: 'Terminée',
  CANCELLED: 'Annulée',
};
export const INTERVENTION_STATUS_TRANSITIONS: Record<InterventionStatus, InterventionStatus[]> = {
  PLANNED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

export interface OperatingRoom {
  id: string;
  name: string;
  service: string;
  status: OperatingRoomStatus;
  createdAt: string;
  updatedAt: string;
}
export interface Intervention {
  id: string;
  patientId: string;
  operatingRoomId: string;
  surgeon: string;
  scheduledAt: string;
  durationMinutes: number;
  status: InterventionStatus;
  createdAt: string;
  updatedAt: string;
}
export interface InterventionHistory {
  id: string;
  interventionId: string;
  action: 'CREATED' | 'UPDATED' | 'STATUS_CHANGED' | 'CANCELLED';
  snapshot: Intervention;
  actorUserId: string;
  createdAt: string;
}
export interface OperatingRoomListResponse {
  items: OperatingRoom[];
}
export interface OperatingRoomResponse {
  room: OperatingRoom;
}
export interface InterventionListResponse {
  items: Intervention[];
}
export interface InterventionResponse {
  intervention: Intervention;
}
export interface InterventionHistoryResponse {
  items: InterventionHistory[];
}
export interface InterventionQuery {
  date?: string;
  operatingRoomId?: string;
  status?: InterventionStatus;
}
export interface CreateOperatingRoomPayload {
  name: string;
  service: string;
  status?: OperatingRoomStatus;
}
export interface CreateInterventionPayload {
  patientId: string;
  operatingRoomId: string;
  surgeon: string;
  scheduledAt: string;
  durationMinutes: number;
}
export type UpdateInterventionPayload = Partial<CreateInterventionPayload> & {
  status?: InterventionStatus;
};
