import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import {
  PharmacyItem,
  PharmacyItemCategory,
  PharmacyItemPayload,
  PharmacyItemUpdate,
  PharmacyStockLevel,
} from '../models/pharmacy-item';
import { PharmacyMovementReason, PharmacyMovementType, PharmacyStockMovement } from '../models/pharmacy-stock-movement';

export interface PharmacyItemQuery { search?: string; category?: PharmacyItemCategory; active?: boolean; }
export interface PharmacyAlertQuery { category?: PharmacyItemCategory; stockStatus?: PharmacyStockLevel; }
export interface PharmacyItemListResponse { items: PharmacyItem[]; }
export interface PharmacyItemResponse { item: PharmacyItem; }
export interface PharmacyMovementQuery { itemId?: string; type?: PharmacyMovementType; dateFrom?: string; dateTo?: string; }
export interface PharmacyMovementPayload { itemId: string; type: PharmacyMovementType; quantity: number; occurredAt: string; reason?: PharmacyMovementReason; comment?: string; }
export interface PharmacyMovementListResponse { items: (PharmacyStockMovement & { itemName?: string })[]; }
export interface PharmacyMovementResponse { movement: PharmacyStockMovement; }

@Injectable({ providedIn: 'root' })
export class PharmacyApi {
  constructor(private readonly http: HttpClient) {}

  list(query: PharmacyItemQuery = {}): Observable<PharmacyItemListResponse> {
    let params = new HttpParams();
    if (query.search) params = params.set('search', query.search);
    if (query.category) params = params.set('category', query.category);
    if (query.active !== undefined) params = params.set('active', String(query.active));
    return this.http.get<PharmacyItemListResponse>(`${API_BASE_URL}/pharmacy/items`, { params });
  }

  listAlerts(query: PharmacyAlertQuery = {}): Observable<PharmacyItemListResponse> {
    let params = new HttpParams();
    if (query.category) params = params.set('category', query.category);
    if (query.stockStatus) params = params.set('stockStatus', query.stockStatus);
    return this.http.get<PharmacyItemListResponse>(`${API_BASE_URL}/pharmacy/items/alerts`, { params });
  }

  get(id: string): Observable<PharmacyItemResponse> {
    return this.http.get<PharmacyItemResponse>(`${API_BASE_URL}/pharmacy/items/${encodeURIComponent(id)}`);
  }

  create(payload: PharmacyItemPayload): Observable<PharmacyItemResponse> {
    return this.http.post<PharmacyItemResponse>(`${API_BASE_URL}/pharmacy/items`, payload);
  }

  update(id: string, payload: PharmacyItemUpdate): Observable<PharmacyItemResponse> {
    return this.http.patch<PharmacyItemResponse>(`${API_BASE_URL}/pharmacy/items/${encodeURIComponent(id)}`, payload);
  }

  deactivate(id: string): Observable<PharmacyItemResponse> {
    return this.http.patch<PharmacyItemResponse>(`${API_BASE_URL}/pharmacy/items/${encodeURIComponent(id)}/deactivate`, {});
  }

  recordMovement(payload: PharmacyMovementPayload): Observable<PharmacyMovementResponse> {
    return this.http.post<PharmacyMovementResponse>(`${API_BASE_URL}/pharmacy/items/movements`, payload);
  }

  listMovements(query: PharmacyMovementQuery = {}): Observable<PharmacyMovementListResponse> {
    let params = new HttpParams();
    if (query.itemId) params = params.set('itemId', query.itemId);
    if (query.type) params = params.set('type', query.type);
    if (query.dateFrom) params = params.set('dateFrom', query.dateFrom);
    if (query.dateTo) params = params.set('dateTo', query.dateTo);
    return this.http.get<PharmacyMovementListResponse>(`${API_BASE_URL}/pharmacy/items/movements`, { params });
  }

  listItemMovements(itemId: string): Observable<PharmacyMovementListResponse> {
    return this.http.get<PharmacyMovementListResponse>(`${API_BASE_URL}/pharmacy/items/${encodeURIComponent(itemId)}/movements`);
  }
}
