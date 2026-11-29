import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import {
  AssignBedPayload,
  BedHistoryResponse,
  BedListResponse,
  BedQuery,
  BedResponse,
  BedTransferResponse,
  CreateBedPayload,
  CreateUnitPayload,
  TransferBedPayload,
  UnitListResponse,
  UnitResponse,
  UpdateBedStatusPayload,
} from '../models/bed';

@Injectable({ providedIn: 'root' })
export class BedApi {
  constructor(private readonly http: HttpClient) {}

  listUnits(): Observable<UnitListResponse> {
    return this.http.get<UnitListResponse>(`${API_BASE_URL}/units`);
  }

  createUnit(payload: CreateUnitPayload): Observable<UnitResponse> {
    return this.http.post<UnitResponse>(`${API_BASE_URL}/units`, payload);
  }

  listBeds(query: BedQuery = {}): Observable<BedListResponse> {
    let params = new HttpParams();
    if (query.unitId) params = params.set('unitId', query.unitId);
    if (query.status) params = params.set('status', query.status);
    if (query.unitKind) params = params.set('unitKind', query.unitKind);
    return this.http.get<BedListResponse>(`${API_BASE_URL}/beds`, { params });
  }

  createBed(payload: CreateBedPayload): Observable<BedResponse> {
    return this.http.post<BedResponse>(`${API_BASE_URL}/beds`, payload);
  }

  assign(bedId: string, payload: AssignBedPayload): Observable<BedResponse> {
    return this.http.post<BedResponse>(
      `${API_BASE_URL}/beds/${encodeURIComponent(bedId)}/assign`,
      payload,
    );
  }

  transfer(bedId: string, payload: TransferBedPayload): Observable<BedTransferResponse> {
    return this.http.post<BedTransferResponse>(
      `${API_BASE_URL}/beds/${encodeURIComponent(bedId)}/transfer`,
      payload,
    );
  }

  release(bedId: string): Observable<BedResponse> {
    return this.http.post<BedResponse>(
      `${API_BASE_URL}/beds/${encodeURIComponent(bedId)}/release`,
      {},
    );
  }

  updateStatus(bedId: string, payload: UpdateBedStatusPayload): Observable<BedResponse> {
    return this.http.patch<BedResponse>(
      `${API_BASE_URL}/beds/${encodeURIComponent(bedId)}/status`,
      payload,
    );
  }

  history(bedId: string): Observable<BedHistoryResponse> {
    return this.http.get<BedHistoryResponse>(
      `${API_BASE_URL}/beds/${encodeURIComponent(bedId)}/history`,
    );
  }
}
