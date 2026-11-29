export const UNIT_KINDS = ['EMERGENCY', 'OR', 'ICU'] as const;
export type UnitKind = (typeof UNIT_KINDS)[number];

export const UNIT_KIND_LABELS: Record<UnitKind, string> = {
  EMERGENCY: 'Urgence',
  OR: 'Bloc',
  ICU: 'ICU',
};

export const BED_TYPES = ['STANDARD', 'MONITORING', 'ISOLATION'] as const;
export type BedType = (typeof BED_TYPES)[number];

export const BED_TYPE_LABELS: Record<BedType, string> = {
  STANDARD: 'Standard',
  MONITORING: 'Monitoring',
  ISOLATION: 'Isolement',
};

export const BED_STATUSES = ['FREE', 'OCCUPIED', 'CLEANING', 'MAINTENANCE', 'RESERVED'] as const;
export type BedStatus = (typeof BED_STATUSES)[number];

export const BED_STATUS_LABELS: Record<BedStatus, string> = {
  FREE: 'Libre',
  OCCUPIED: 'Occupé',
  CLEANING: 'En nettoyage',
  MAINTENANCE: 'Maintenance',
  RESERVED: 'Réservé',
};

export const BED_ASSIGNMENT_EVENTS = ['ASSIGNED', 'TRANSFERRED', 'RELEASED'] as const;
export type BedAssignmentEventType = (typeof BED_ASSIGNMENT_EVENTS)[number];

export const BED_ASSIGNMENT_EVENT_LABELS: Record<BedAssignmentEventType, string> = {
  ASSIGNED: 'Attribution',
  TRANSFERRED: 'Transfert',
  RELEASED: 'Libération',
};

export interface Unit {
  id: string;
  name: string;
  kind: UnitKind;
  createdAt: string;
  updatedAt: string;
}

export interface Bed {
  id: string;
  unitId: string;
  code: string;
  type: BedType;
  status: BedStatus;
  currentPatientId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BedAssignmentEvent {
  id: string;
  bedId: string;
  patientId: string;
  event: BedAssignmentEventType;
  fromBedId: string | null;
  toBedId: string | null;
  actorUserId: string;
  createdAt: string;
}

export interface UnitListResponse {
  items: Unit[];
}

export interface UnitResponse {
  unit: Unit;
}

export interface BedListResponse {
  items: Bed[];
}

export interface BedResponse {
  bed: Bed;
}

export interface BedTransferResponse {
  from: Bed;
  to: Bed;
}

export interface BedHistoryResponse {
  items: BedAssignmentEvent[];
}

export interface BedQuery {
  unitId?: string;
  status?: BedStatus;
  unitKind?: UnitKind;
}

export interface CreateUnitPayload {
  name: string;
  kind: UnitKind;
}

export interface CreateBedPayload {
  unitId: string;
  code: string;
  type: BedType;
}

export interface AssignBedPayload {
  patientId: string;
}

export interface TransferBedPayload {
  toBedId: string;
}

export interface UpdateBedStatusPayload {
  status: BedStatus;
}
