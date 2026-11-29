export const PHARMACY_MOVEMENT_TYPES = ['IN', 'OUT'] as const;
export type PharmacyMovementType = (typeof PHARMACY_MOVEMENT_TYPES)[number];
export const PHARMACY_MOVEMENT_TYPE_LABELS: Record<PharmacyMovementType, string> = { IN: 'Entrée', OUT: 'Sortie' };
export const PHARMACY_MOVEMENT_REASONS = ['USAGE', 'DISPENSING', 'LOSS', 'RETURN', 'CORRECTION'] as const;
export type PharmacyMovementReason = (typeof PHARMACY_MOVEMENT_REASONS)[number];
export const PHARMACY_MOVEMENT_REASON_LABELS: Record<PharmacyMovementReason, string> = { USAGE: 'Utilisation', DISPENSING: 'Dispensation', LOSS: 'Perte', RETURN: 'Retour', CORRECTION: 'Correction' };

export interface PharmacyStockMovement {
  id: string;
  itemId: string;
  userId: string;
  type: PharmacyMovementType;
  quantity: number;
  reason: PharmacyMovementReason | null;
  occurredAt: string;
  comment: string | null;
  createdAt: string;
  itemName?: string;
}
