export const ICU_CONDITIONS = ['STABLE', 'WATCH', 'CRITICAL'] as const;
export type IcuCondition = (typeof ICU_CONDITIONS)[number];

export const ICU_CONDITION_LABELS: Record<IcuCondition, string> = {
  STABLE: 'Stable',
  WATCH: 'À surveiller',
  CRITICAL: 'Critique',
};

export const ICU_STAY_EVENTS = ['ADMITTED', 'DISCHARGED', 'CONDITION_CHANGED', 'NOTES_UPDATED'] as const;
export type IcuStayEventType = (typeof ICU_STAY_EVENTS)[number];

export const ICU_STAY_EVENT_LABELS: Record<IcuStayEventType, string> = {
  ADMITTED: 'Entrée',
  DISCHARGED: 'Sortie',
  CONDITION_CHANGED: 'Changement d’état',
  NOTES_UPDATED: 'Commentaire',
};

export interface IcuStay {
  id: string;
  patientId: string;
  bedId: string;
  condition: IcuCondition;
  internalNotes: string | null;
  admittedAt: string;
  dischargedAt: string | null;
  admittedById: string;
  dischargedById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface IcuStayEvent {
  id: string;
  stayId: string;
  event: IcuStayEventType;
  previousCondition: IcuCondition | null;
  condition: IcuCondition | null;
  notes: string | null;
  actorUserId: string;
  createdAt: string;
}

export interface IcuStayListResponse {
  items: IcuStay[];
}

export interface IcuStayResponse {
  stay: IcuStay;
}

export interface IcuStayHistoryResponse {
  items: IcuStayEvent[];
}

export interface IcuStayQuery {
  activeOnly?: boolean;
}

export interface AdmitIcuStayPayload {
  patientId: string;
  bedId: string;
  condition?: IcuCondition;
  internalNotes?: string | null;
}

export interface UpdateIcuConditionPayload {
  condition: IcuCondition;
}

export interface UpdateIcuNotesPayload {
  internalNotes: string | null;
}
