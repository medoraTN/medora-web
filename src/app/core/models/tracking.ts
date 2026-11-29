export const TRACKING_SERVICES = ['ICU', 'OR'] as const;
export type TrackingService = (typeof TRACKING_SERVICES)[number];

export const TRACKING_SERVICE_LABELS: Record<TrackingService, string> = {
  ICU: 'ICU',
  OR: 'Bloc',
};

export const TRACKING_STATUSES = [
  'STABLE',
  'WATCH',
  'CRITICAL',
  'PLANNED',
  'IN_PROGRESS',
] as const;
export type TrackingStatus = (typeof TRACKING_STATUSES)[number];

export const TRACKING_STATUS_LABELS: Record<TrackingStatus, string> = {
  STABLE: 'Stable',
  WATCH: 'À surveiller',
  CRITICAL: 'Critique',
  PLANNED: 'Planifiée',
  IN_PROGRESS: 'En cours',
};

export interface TrackingItem {
  id: string;
  kind: TrackingService;
  patientId: string;
  location: string;
  status: string;
  lastComment: string | null;
  occurredAt: string;
}

export interface TrackingListResponse {
  items: TrackingItem[];
}

export interface TrackingQuery {
  service?: TrackingService;
  status?: string;
  date?: string;
}
