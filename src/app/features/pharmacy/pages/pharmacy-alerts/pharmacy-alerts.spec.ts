import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Auth } from '../../../../core/services/auth';
import { PharmacyApi } from '../../../../core/services/pharmacy-api';
import { PharmacyAlerts } from './pharmacy-alerts';

describe('PharmacyAlerts', () => {
  let fixture: ComponentFixture<PharmacyAlerts>;
  let component: PharmacyAlerts;
  let api: { listAlerts: ReturnType<typeof vi.fn> };

  const outItem = {
    id: 'item-out',
    name: 'Gants',
    category: 'CONSUMABLE' as const,
    unit: 'boîte',
    quantity: 0,
    alertThreshold: 4,
    isActive: true,
    createdAt: '',
    updatedAt: '',
  };
  const lowItem = {
    id: 'item-low',
    name: 'Gaze',
    category: 'CONSUMABLE' as const,
    unit: 'paquet',
    quantity: 2,
    alertThreshold: 5,
    isActive: true,
    createdAt: '',
    updatedAt: '',
  };

  beforeEach(async () => {
    api = {
      listAlerts: vi.fn().mockReturnValue(of({ items: [outItem, lowItem] })),
    };
    await TestBed.configureTestingModule({
      imports: [PharmacyAlerts],
      providers: [
        provideRouter([]),
        { provide: PharmacyApi, useValue: api },
        { provide: Auth, useValue: { user: () => ({ role: 'ADMIN_STAFF' }) } },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(PharmacyAlerts);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('loads alerts sorted by the API and shows rupture/stock bas badges', () => {
    expect(api.listAlerts).toHaveBeenCalledWith({});
    expect(component.items()).toEqual([outItem, lowItem]);
    expect(component.stockLevel(outItem)).toBe('OUT_OF_STOCK');
    expect(component.stockLevel(lowItem)).toBe('LOW_STOCK');
    expect(fixture.nativeElement.textContent).toContain('Rupture');
    expect(fixture.nativeElement.textContent).toContain('Stock bas');
    expect(component.loading()).toBe(false);
  });

  it('filters by category and stock status', () => {
    component.selectedCategory = 'CONSUMABLE';
    component.selectedStockStatus = 'OUT_OF_STOCK';
    component.load();
    expect(api.listAlerts).toHaveBeenLastCalledWith({
      category: 'CONSUMABLE',
      stockStatus: 'OUT_OF_STOCK',
    });
  });

  it('shows an empty state when there are no alerts', () => {
    api.listAlerts.mockReturnValue(of({ items: [] }));
    component.load();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Aucune alerte de stock.');
  });

  it('shows an error state when the API fails', () => {
    api.listAlerts.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500, error: { error: { message: 'Échec serveur' } } })),
    );
    component.load();
    fixture.detectChanges();
    expect(component.error()).toBe('Échec serveur');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain('Échec serveur');
  });
});
