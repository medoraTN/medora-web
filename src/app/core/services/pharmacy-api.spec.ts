import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { API_BASE_URL } from '../config/api.config';
import { PharmacyApi } from './pharmacy-api';

describe('PharmacyApi', () => {
  let service: PharmacyApi;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PharmacyApi);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('lists by search/category and creates, updates, fetches and deactivates items', () => {
    service.list({ search: 'Para', category: 'MEDICATION', active: true }).subscribe();
    const list = http.expectOne(`${API_BASE_URL}/pharmacy/items?search=Para&category=MEDICATION&active=true`);
    expect(list.request.method).toBe('GET');
    list.flush({ items: [] });

    const item = { id: 'item-1', name: 'Paracetamol', category: 'MEDICATION', unit: 'box', quantity: 2, alertThreshold: 4, isActive: true, createdAt: '', updatedAt: '' };
    service.create({ name: item.name, category: 'MEDICATION', unit: 'box', quantity: 2, alertThreshold: 4 }).subscribe();
    const create = http.expectOne(`${API_BASE_URL}/pharmacy/items`);
    expect(create.request.method).toBe('POST');
    create.flush({ item });
    service.get('item/1').subscribe();
    expect(http.expectOne(`${API_BASE_URL}/pharmacy/items/item%2F1`).request.method).toBe('GET');
    service.update('item-1', { quantity: 0 }).subscribe();
    const update = http.expectOne(`${API_BASE_URL}/pharmacy/items/item-1`);
    expect(update.request.method).toBe('PATCH');
    update.flush({ item: { ...item, quantity: 0 } });
    service.deactivate('item-1').subscribe();
    const deactivate = http.expectOne(`${API_BASE_URL}/pharmacy/items/item-1/deactivate`);
    expect(deactivate.request.method).toBe('PATCH');
    deactivate.flush({ item: { ...item, isActive: false } });
    service.recordMovement({ itemId: 'item-1', type: 'OUT', quantity: 1, reason: 'USAGE', occurredAt: '2026-11-20T10:00:00.000Z' }).subscribe();
    const movement = http.expectOne(`${API_BASE_URL}/pharmacy/items/movements`);
    expect(movement.request.method).toBe('POST');
    movement.flush({ movement: { id: 'move-1' } });
    service.listMovements({ type: 'OUT', dateFrom: '2026-11-20T00:00:00.000Z' }).subscribe();
    const history = http.expectOne(`${API_BASE_URL}/pharmacy/items/movements?type=OUT&dateFrom=2026-11-20T00:00:00.000Z`);
    expect(history.request.method).toBe('GET');
    history.flush({ items: [] });
    service.listItemMovements('item-1').subscribe();
    http.expectOne(`${API_BASE_URL}/pharmacy/items/item-1/movements`).flush({ items: [] });
  });

  it('lists stock alerts with category and stockStatus filters', () => {
    service.listAlerts({ category: 'CONSUMABLE', stockStatus: 'OUT_OF_STOCK' }).subscribe();
    const alerts = http.expectOne(
      `${API_BASE_URL}/pharmacy/items/alerts?category=CONSUMABLE&stockStatus=OUT_OF_STOCK`,
    );
    expect(alerts.request.method).toBe('GET');
    alerts.flush({ items: [] });
  });
});
