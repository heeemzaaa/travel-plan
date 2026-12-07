import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { PaymentMethod, PaymentProvider, PaymentValidationResponse } from '../models/types';

@Injectable({ providedIn: 'root' })
export class PaymentService {
  private readonly baseUrl = '/api/payments';

  constructor(private http: HttpClient) {}

  getAll(userId?: string): Observable<PaymentMethod[]> {
    if (userId) {
      return this.http.get<PaymentMethod[]>(this.baseUrl, { params: { userId } });
    }
    return this.http.get<PaymentMethod[]>(this.baseUrl);
  }

  create(payload: PaymentMethod): Observable<PaymentMethod> {
    return this.http.post<PaymentMethod>(this.baseUrl, payload);
  }

  update(id: string, payload: PaymentMethod): Observable<PaymentMethod> {
    return this.http.put<PaymentMethod>(`${this.baseUrl}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }

  validate(provider: PaymentProvider, accountIdentifier: string): Observable<PaymentValidationResponse> {
    return this.http.post<PaymentValidationResponse>(`${this.baseUrl}/validate`, {
      provider,
      accountIdentifier,
    });
  }
}
