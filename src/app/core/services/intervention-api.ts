import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import {
  CreateInterventionPayload,
  CreateOperatingRoomPayload,
  InterventionHistoryResponse,
  InterventionListResponse,
  InterventionQuery,
  InterventionResponse,
  OperatingRoomListResponse,
  OperatingRoomResponse,
  OperatingRoomStatus,
  UpdateInterventionPayload,
} from '../models/intervention';

@Injectable({ providedIn: 'root' })
export class InterventionApi {
  constructor(private readonly http: HttpClient) {}
  listRooms(): Observable<OperatingRoomListResponse> {
    return this.http.get<OperatingRoomListResponse>(`${API_BASE_URL}/operating-rooms`);
  }
  createRoom(payload: CreateOperatingRoomPayload): Observable<OperatingRoomResponse> {
    return this.http.post<OperatingRoomResponse>(`${API_BASE_URL}/operating-rooms`, payload);
  }
  updateRoomStatus(id: string, status: OperatingRoomStatus): Observable<OperatingRoomResponse> {
    return this.http.patch<OperatingRoomResponse>(
      `${API_BASE_URL}/operating-rooms/${encodeURIComponent(id)}/status`,
      { status },
    );
  }
  list(query: InterventionQuery = {}): Observable<InterventionListResponse> {
    let params = new HttpParams();
    if (query.date) params = params.set('date', query.date);
    if (query.operatingRoomId) params = params.set('operatingRoomId', query.operatingRoomId);
    if (query.status) params = params.set('status', query.status);
    return this.http.get<InterventionListResponse>(`${API_BASE_URL}/interventions`, { params });
  }
  create(payload: CreateInterventionPayload): Observable<InterventionResponse> {
    return this.http.post<InterventionResponse>(`${API_BASE_URL}/interventions`, payload);
  }
  update(id: string, payload: UpdateInterventionPayload): Observable<InterventionResponse> {
    return this.http.patch<InterventionResponse>(
      `${API_BASE_URL}/interventions/${encodeURIComponent(id)}`,
      payload,
    );
  }
  cancel(id: string): Observable<InterventionResponse> {
    return this.http.delete<InterventionResponse>(
      `${API_BASE_URL}/interventions/${encodeURIComponent(id)}`,
    );
  }
  history(id: string): Observable<InterventionHistoryResponse> {
    return this.http.get<InterventionHistoryResponse>(
      `${API_BASE_URL}/interventions/${encodeURIComponent(id)}/history`,
    );
  }
}
