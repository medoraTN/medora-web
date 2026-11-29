import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import {
  AdmitIcuStayPayload,
  IcuStayHistoryResponse,
  IcuStayListResponse,
  IcuStayQuery,
  IcuStayResponse,
  UpdateIcuConditionPayload,
  UpdateIcuNotesPayload,
} from '../models/icu';

@Injectable({ providedIn: 'root' })
export class IcuApi {
  constructor(private readonly http: HttpClient) {}

  list(query: IcuStayQuery = {}): Observable<IcuStayListResponse> {
    let params = new HttpParams();
    if (query.activeOnly !== undefined) {
      params = params.set('activeOnly', String(query.activeOnly));
    }
    return this.http.get<IcuStayListResponse>(`${API_BASE_URL}/icu/stays`, { params });
  }

  admit(payload: AdmitIcuStayPayload): Observable<IcuStayResponse> {
    return this.http.post<IcuStayResponse>(`${API_BASE_URL}/icu/stays`, payload);
  }

  updateCondition(id: string, payload: UpdateIcuConditionPayload): Observable<IcuStayResponse> {
    return this.http.patch<IcuStayResponse>(
      `${API_BASE_URL}/icu/stays/${encodeURIComponent(id)}/condition`,
      payload,
    );
  }

  updateNotes(id: string, payload: UpdateIcuNotesPayload): Observable<IcuStayResponse> {
    return this.http.patch<IcuStayResponse>(
      `${API_BASE_URL}/icu/stays/${encodeURIComponent(id)}/notes`,
      payload,
    );
  }

  discharge(id: string): Observable<IcuStayResponse> {
    return this.http.post<IcuStayResponse>(
      `${API_BASE_URL}/icu/stays/${encodeURIComponent(id)}/discharge`,
      {},
    );
  }

  history(id: string): Observable<IcuStayHistoryResponse> {
    return this.http.get<IcuStayHistoryResponse>(
      `${API_BASE_URL}/icu/stays/${encodeURIComponent(id)}/history`,
    );
  }
}
