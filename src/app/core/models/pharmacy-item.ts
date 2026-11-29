export const PHARMACY_ITEM_CATEGORIES = ['MEDICATION', 'CONSUMABLE', 'EQUIPMENT'] as const;
export type PharmacyItemCategory = (typeof PHARMACY_ITEM_CATEGORIES)[number];

export const PHARMACY_CATEGORY_LABELS: Record<PharmacyItemCategory, string> = {
  MEDICATION: 'Médicament',
  CONSUMABLE: 'Consommable',
  EQUIPMENT: 'Matériel',
};

export type PharmacyStockLevel = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';
export const PHARMACY_STOCK_LABELS: Record<PharmacyStockLevel, string> = {
  IN_STOCK: 'Disponible',
  LOW_STOCK: 'Stock bas',
  OUT_OF_STOCK: 'Rupture',
};

export interface PharmacyItem {
  id: string;
  name: string;
  category: PharmacyItemCategory;
  unit: string;
  quantity: number;
  alertThreshold: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type PharmacyItemPayload = Pick<PharmacyItem, 'name' | 'category' | 'unit' | 'alertThreshold'> & { quantity?: number };
export type PharmacyItemUpdate = Partial<PharmacyItemPayload>;

export function pharmacyStockLevel(item: Pick<PharmacyItem, 'quantity' | 'alertThreshold'>): PharmacyStockLevel {
  if (item.quantity === 0) return 'OUT_OF_STOCK';
  if (item.quantity <= item.alertThreshold) return 'LOW_STOCK';
  return 'IN_STOCK';
}
