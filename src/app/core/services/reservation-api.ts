import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import {
  CreateReservationPayload,
  ReservationHistoryResponse,
  ReservationListResponse,
  ReservationQuery,
  ReservationReminderQuery,
  ReservationResponse,
  ReservationSlotQuery,
  ReservationSlotsResponse,
  RescheduleReservationPayload,
  UpdateReservationPayload,
} from '../models/reservation';

@Injectable({ providedIn: 'root' })
export class ReservationApi {
  constructor(private readonly http: HttpClient) {}

  list(query: ReservationQuery = {}): Observable<ReservationListResponse> {
    let params = new HttpParams();
    if (query.date) params = params.set('date', query.date);
    if (query.dateFrom) params = params.set('dateFrom', query.dateFrom);
    if (query.dateTo) params = params.set('dateTo', query.dateTo);
    if (query.status) params = params.set('status', query.status);
    if (query.serviceType) params = params.set('serviceType', query.serviceType);
    if (query.patientId) params = params.set('patientId', query.patientId);
    if (query.roomId) params = params.set('roomId', query.roomId);
    return this.http.get<ReservationListResponse>(`${API_BASE_URL}/reservations`, { params });
  }

  listReminders(query: ReservationReminderQuery = {}): Observable<ReservationListResponse> {
    let params = new HttpParams();
    if (query.date) params = params.set('date', query.date);
    if (query.status) params = params.set('status', query.status);
    if (query.serviceType) params = params.set('serviceType', query.serviceType);
    return this.http.get<ReservationListResponse>(`${API_BASE_URL}/reservations/reminders`, {
      params,
    });
  }

  listSlots(query: ReservationSlotQuery): Observable<ReservationSlotsResponse> {
    let params = new HttpParams()
      .set('date', query.date)
      .set('serviceType', query.serviceType)
      .set('durationMinutes', String(query.durationMinutes));
    if (query.roomId) params = params.set('roomId', query.roomId);
    if (query.excludeReservationId) {
      params = params.set('excludeReservationId', query.excludeReservationId);
    }
    return this.http.get<ReservationSlotsResponse>(`${API_BASE_URL}/reservations/slots`, {
      params,
    });
  }

  history(id: string): Observable<ReservationHistoryResponse> {
    return this.http.get<ReservationHistoryResponse>(
      `${API_BASE_URL}/reservations/${encodeURIComponent(id)}/history`,
    );
  }

  create(payload: CreateReservationPayload): Observable<ReservationResponse> {
    return this.http.post<ReservationResponse>(`${API_BASE_URL}/reservations`, payload);
  }

  update(id: string, payload: UpdateReservationPayload): Observable<ReservationResponse> {
    return this.http.patch<ReservationResponse>(
      `${API_BASE_URL}/reservations/${encodeURIComponent(id)}`,
      payload,
    );
  }

  reschedule(id: string, payload: RescheduleReservationPayload): Observable<ReservationResponse> {
    return this.http.post<ReservationResponse>(
      `${API_BASE_URL}/reservations/${encodeURIComponent(id)}/reschedule`,
      payload,
    );
  }

  cancel(id: string, reason?: string | null): Observable<ReservationResponse> {
    return this.http.request<ReservationResponse>(
      'DELETE',
      `${API_BASE_URL}/reservations/${encodeURIComponent(id)}`,
      {
        body: reason ? { reason } : {},
      },
    );
  }
}
