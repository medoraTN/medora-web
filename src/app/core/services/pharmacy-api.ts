import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { PharmacyItem, PharmacyItemCategory, PharmacyItemPayload, PharmacyItemUpdate } from '../models/pharmacy-item';

export interface PharmacyItemQuery { search?: string; category?: PharmacyItemCategory; active?: boolean; }
export interface PharmacyItemListResponse { items: PharmacyItem[]; }
export interface PharmacyItemResponse { item: PharmacyItem; }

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
}
