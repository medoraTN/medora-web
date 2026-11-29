import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Auth } from '../../../../core/services/auth';
import { PharmacyApi } from '../../../../core/services/pharmacy-api';
import { PharmacyCatalog } from './pharmacy-catalog';

describe('PharmacyCatalog', () => {
  let fixture: ComponentFixture<PharmacyCatalog>;
  let component: PharmacyCatalog;
  let api: { list: ReturnType<typeof vi.fn>; get: ReturnType<typeof vi.fn>; create: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn>; deactivate: ReturnType<typeof vi.fn>; recordMovement: ReturnType<typeof vi.fn>; listMovements: ReturnType<typeof vi.fn>; listItemMovements: ReturnType<typeof vi.fn> };
  const item = { id: 'item-1', name: 'Gaze', category: 'CONSUMABLE' as const, unit: 'pack', quantity: 0, alertThreshold: 3, isActive: true, createdAt: '', updatedAt: '' };
  beforeEach(async () => {
    api = { list: vi.fn().mockReturnValue(of({ items: [item] })), get: vi.fn(), create: vi.fn().mockReturnValue(of({ item })), update: vi.fn().mockReturnValue(of({ item })), deactivate: vi.fn().mockReturnValue(of({ item: { ...item, isActive: false } })), recordMovement: vi.fn().mockReturnValue(of({ movement: {} })), listMovements: vi.fn().mockReturnValue(of({ items: [] })), listItemMovements: vi.fn().mockReturnValue(of({ items: [] })) };
    await TestBed.configureTestingModule({ imports: [PharmacyCatalog], providers: [provideRouter([]), { provide: PharmacyApi, useValue: api }, { provide: Auth, useValue: { user: () => ({ role: 'ADMIN_STAFF' }) } }] }).compileComponents();
    fixture = TestBed.createComponent(PharmacyCatalog); component = fixture.componentInstance; fixture.detectChanges();
  });
  it('loads items and displays out-of-stock state', () => {
    expect(component.items()).toEqual([item]);
    expect(component.stockLevel(item)).toBe('OUT_OF_STOCK');
    expect(fixture.nativeElement.textContent).toContain('Rupture');
  });
  it('filters and creates an item', () => {
    component.search = 'Gaze'; component.selectedCategory = 'CONSUMABLE'; component.load();
    expect(api['list']).toHaveBeenLastCalledWith({ search: 'Gaze', category: 'CONSUMABLE' });
    component.startCreate(); component.form = { name: 'Gants', category: 'CONSUMABLE', unit: 'boîte', quantity: 5, alertThreshold: 2 }; component.save();
    expect(api['create']).toHaveBeenCalledWith(component.form);
    expect(component.success()).toBe('Article créé.');
  });
  it('deactivates an item after confirmation', () => {
    vi.spyOn(globalThis, 'confirm').mockReturnValue(true);
    component.deactivate(item);
    expect(api['deactivate']).toHaveBeenCalledWith(item.id);
    expect(component.success()).toBe('Article désactivé.');
  });
  it('records a stock movement and opens item history on the same page', () => {
    component.openMovement(item, 'OUT');
    component.movementQuantity = 2;
    component.movementReason = 'LOSS';
    component.recordMovement();
    expect(api['recordMovement']).toHaveBeenCalledWith(expect.objectContaining({ itemId: item.id, type: 'OUT', quantity: 2, reason: 'LOSS' }));
    component.openHistory(item);
    expect(api['listItemMovements']).toHaveBeenCalledWith(item.id);
  });
});
