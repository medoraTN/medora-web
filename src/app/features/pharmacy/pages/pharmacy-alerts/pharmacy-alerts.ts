import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import {
  PHARMACY_CATEGORY_LABELS,
  PHARMACY_ITEM_CATEGORIES,
  PHARMACY_STOCK_LABELS,
  PharmacyItem,
  PharmacyItemCategory,
  PharmacyStockLevel,
  pharmacyStockLevel,
} from '../../../../core/models/pharmacy-item';
import { Auth } from '../../../../core/services/auth';
import { PharmacyApi } from '../../../../core/services/pharmacy-api';

@Component({
  selector: 'app-pharmacy-alerts',
  imports: [FormsModule, RouterLink],
  templateUrl: './pharmacy-alerts.html',
  styleUrl: './pharmacy-alerts.css',
})
export class PharmacyAlerts {
  private readonly api = inject(PharmacyApi);
  private readonly auth = inject(Auth);

  readonly isAdmin = computed(() => this.auth.user()?.role === 'ADMIN');
  readonly items = signal<PharmacyItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal('');
  readonly categories = PHARMACY_ITEM_CATEGORIES;
  readonly categoryLabels = PHARMACY_CATEGORY_LABELS;
  readonly stockLabels = PHARMACY_STOCK_LABELS;
  readonly stockStatuses: PharmacyStockLevel[] = ['IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK'];

  selectedCategory: PharmacyItemCategory | '' = '';
  selectedStockStatus: PharmacyStockLevel | '' = '';

  constructor() {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api
      .listAlerts({
        ...(this.selectedCategory ? { category: this.selectedCategory } : {}),
        ...(this.selectedStockStatus ? { stockStatus: this.selectedStockStatus } : {}),
      })
      .subscribe({
        next: ({ items }) => {
          this.items.set(items);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(this.describe(err));
          this.loading.set(false);
        },
      });
  }

  stockLevel(item: PharmacyItem): PharmacyStockLevel {
    return pharmacyStockLevel(item);
  }

  private describe(error: HttpErrorResponse): string {
    if (error.status === 0) return 'Impossible de joindre le serveur pharmacie.';
    return error.error?.error?.message ?? 'Une erreur est survenue.';
  }
}
