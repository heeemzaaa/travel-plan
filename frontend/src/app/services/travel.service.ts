import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Travel } from '../models/types';

@Injectable({ providedIn: 'root' })
export class TravelService {
  private readonly baseUrl = '/api/travels';

  constructor(private http: HttpClient) {}

  getAll(): Observable<Travel[]> {
    return this.http.get<Travel[]>(this.baseUrl);
  }

  create(payload: Travel): Observable<Travel> {
    return this.http.post<Travel>(this.baseUrl, payload);
  }

  update(id: string, payload: Travel): Observable<Travel> {
    return this.http.put<Travel>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
