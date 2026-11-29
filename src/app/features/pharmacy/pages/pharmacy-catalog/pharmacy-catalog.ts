import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { Auth } from '../../../../core/services/auth';
import { PharmacyApi } from '../../../../core/services/pharmacy-api';
import { PHARMACY_MOVEMENT_REASON_LABELS, PHARMACY_MOVEMENT_REASONS, PHARMACY_MOVEMENT_TYPE_LABELS, PharmacyMovementReason, PharmacyMovementType, PharmacyStockMovement } from '../../../../core/models/pharmacy-stock-movement';
import { PHARMACY_CATEGORY_LABELS, PHARMACY_ITEM_CATEGORIES, PHARMACY_STOCK_LABELS, PharmacyItem, PharmacyItemCategory, PharmacyItemPayload, pharmacyStockLevel } from '../../../../core/models/pharmacy-item';

@Component({ selector: 'app-pharmacy-catalog', imports: [DatePipe, FormsModule, RouterLink], templateUrl: './pharmacy-catalog.html', styleUrl: './pharmacy-catalog.css' })
export class PharmacyCatalog {
  private readonly api = inject(PharmacyApi);
  private readonly auth = inject(Auth);
  readonly canManage = computed(() => ['ADMIN', 'ADMIN_STAFF'].includes(this.auth.user()?.role ?? ''));
  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');
  readonly items = signal<PharmacyItem[]>([]);
  readonly loading = signal(true);
  readonly acting = signal(false);
  readonly error = signal('');
  readonly success = signal('');
  readonly movements = signal<PharmacyStockMovement[]>([]);
  readonly historyItem = signal<PharmacyItem | null>(null);
  readonly movementTypeLabels = PHARMACY_MOVEMENT_TYPE_LABELS;
  readonly movementReasonLabels = PHARMACY_MOVEMENT_REASON_LABELS;
  readonly movementReasons = PHARMACY_MOVEMENT_REASONS;
  readonly categories = PHARMACY_ITEM_CATEGORIES;
  readonly categoryLabels = PHARMACY_CATEGORY_LABELS;
  readonly stockLabels = PHARMACY_STOCK_LABELS;
  search = '';
  selectedCategory: PharmacyItemCategory | '' = '';
  showInactive = false;
  editingId = '';
  showForm = false;
  form: PharmacyItemPayload = this.emptyForm();
  showMovementForm = false;
  movementItemId = '';
  movementType: PharmacyMovementType = 'IN';
  movementQuantity = 1;
  movementReason: PharmacyMovementReason = 'USAGE';
  movementDate = new Date().toISOString().slice(0, 16);
  movementComment = '';
  filterType: PharmacyMovementType | '' = '';
  filterItemId = '';
  filterDateFrom = '';
  filterDateTo = '';
  constructor() { this.load(); }
  load(): void {
    this.loading.set(true); this.error.set('');
    this.api.list({ ...(this.search.trim() ? { search: this.search.trim() } : {}), ...(this.selectedCategory ? { category: this.selectedCategory } : {}), ...(this.showInactive ? { active: false } : {}) }).subscribe({
      next: ({ items }) => { this.items.set(items); this.loading.set(false); },
      error: (err: HttpErrorResponse) => { this.error.set(this.describe(err)); this.loading.set(false); },
    });
  }
  stockLevel(item: PharmacyItem) { return pharmacyStockLevel(item); }
  startCreate(): void { this.editingId = ''; this.form = this.emptyForm(); this.showForm = true; }
  startEdit(item: PharmacyItem): void { this.editingId = item.id; this.form = { name: item.name, category: item.category, unit: item.unit, alertThreshold: item.alertThreshold }; this.showForm = true; }
  openMovement(item: PharmacyItem, type: PharmacyMovementType): void {
    this.movementItemId = item.id; this.movementType = type; this.movementQuantity = 1; this.movementReason = 'USAGE'; this.movementDate = new Date().toISOString().slice(0, 16); this.movementComment = ''; this.showMovementForm = true; this.error.set('');
  }
  recordMovement(): void {
    if (!this.canManage() || this.acting()) return;
    if (!Number.isInteger(this.movementQuantity) || this.movementQuantity <= 0 || !this.movementDate) { this.error.set('Saisissez une quantité positive et une date valides.'); return; }
    this.acting.set(true); this.error.set(''); this.success.set('');
    this.api.recordMovement({ itemId: this.movementItemId, type: this.movementType, quantity: this.movementQuantity, occurredAt: new Date(this.movementDate).toISOString(), ...(this.movementType === 'OUT' ? { reason: this.movementReason } : {}), ...(this.movementComment.trim() ? { comment: this.movementComment.trim() } : {}) }).subscribe({
      next: () => { this.acting.set(false); this.showMovementForm = false; this.success.set(this.movementType === 'IN' ? 'Entrée de stock enregistrée.' : 'Sortie de stock enregistrée.'); this.load(); if (this.historyItem()?.id === this.movementItemId) this.openHistory(this.historyItem()!); this.loadMovements(); },
      error: (err: HttpErrorResponse) => { this.acting.set(false); this.error.set(this.describe(err)); },
    });
  }
  openHistory(item: PharmacyItem): void {
    this.historyItem.set(item);
    this.api.listItemMovements(item.id).subscribe({ next: ({ items }) => this.movements.set(items), error: (err: HttpErrorResponse) => this.error.set(this.describe(err)) });
  }
  loadMovements(): void {
    this.historyItem.set(null);
    this.api.listMovements({ ...(this.filterItemId ? { itemId: this.filterItemId } : {}), ...(this.filterType ? { type: this.filterType } : {}), ...(this.filterDateFrom ? { dateFrom: new Date(`${this.filterDateFrom}T00:00:00`).toISOString() } : {}), ...(this.filterDateTo ? { dateTo: new Date(`${this.filterDateTo}T23:59:59.999`).toISOString() } : {}) }).subscribe({ next: ({ items }) => this.movements.set(items), error: (err: HttpErrorResponse) => this.error.set(this.describe(err)) });
  }
  save(): void {
    if (!this.canManage() || this.acting()) return;
    const payload = { ...this.form, name: this.form.name.trim(), unit: this.form.unit.trim() };
    if (!payload.name || !payload.unit || (payload.quantity !== undefined && (payload.quantity < 0 || !Number.isInteger(payload.quantity))) || payload.alertThreshold < 0 || !Number.isInteger(payload.alertThreshold)) { this.error.set('Vérifiez le nom, l’unité, la quantité et le seuil.'); return; }
    this.acting.set(true); this.error.set(''); this.success.set('');
    const request = this.editingId ? this.api.update(this.editingId, payload) : this.api.create(payload);
    request.subscribe({ next: () => { this.acting.set(false); this.showForm = false; this.success.set(this.editingId ? 'Article modifié.' : 'Article créé.'); this.load(); }, error: (err: HttpErrorResponse) => { this.acting.set(false); this.error.set(this.describe(err)); } });
  }
  deactivate(item: PharmacyItem): void {
    if (!this.canManage() || this.acting() || !confirm(`Désactiver ${item.name} ?`)) return;
    this.acting.set(true); this.error.set(''); this.success.set('');
    this.api.deactivate(item.id).subscribe({ next: () => { this.acting.set(false); this.success.set('Article désactivé.'); this.load(); }, error: (err: HttpErrorResponse) => { this.acting.set(false); this.error.set(this.describe(err)); } });
  }
  private emptyForm(): PharmacyItemPayload { return { name: '', category: 'MEDICATION', unit: '', alertThreshold: 0 }; }
  private describe(error: HttpErrorResponse): string { if (error.status === 0) return 'Impossible de joindre le serveur pharmacie.'; return error.error?.error?.message ?? 'Une erreur est survenue.'; }
}
