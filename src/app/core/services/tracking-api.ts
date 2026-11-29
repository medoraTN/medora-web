import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { API_BASE_URL } from '../config/api.config';
import { TrackingListResponse, TrackingQuery } from '../models/tracking';

@Injectable({ providedIn: 'root' })
export class TrackingApi {
  constructor(private readonly http: HttpClient) {}

  list(query: TrackingQuery = {}): Observable<TrackingListResponse> {
    let params = new HttpParams();
    if (query.service) params = params.set('service', query.service);
    if (query.status) params = params.set('status', query.status);
    if (query.date) params = params.set('date', query.date);
    return this.http.get<TrackingListResponse>(`${API_BASE_URL}/tracking`, { params });
  }
}
