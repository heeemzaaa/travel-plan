import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PaymentService } from './payment.service';
import { PaymentMethod } from '../models/types';

describe('PaymentService', () => {
  let service: PaymentService;
  let http: HttpTestingController;
  const method: PaymentMethod = {
    id: 'p1', userId: 'u1', provider: 'STRIPE', accountIdentifier: 'pm_card_visa',
    default: false, status: 'ACTIVE',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(PaymentService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets payment methods with and without a user filter', () => {
    service.getAll('u1').subscribe();
    const filtered = http.expectOne((request) => request.url === '/api/payments' && request.params.get('userId') === 'u1');
    expect(filtered.request.method).toBe('GET');
    filtered.flush([method]);

    service.getAll().subscribe();
    const all = http.expectOne('/api/payments');
    expect(all.request.params.keys()).toEqual([]);
    all.flush([method]);
  });

  it('creates, updates, deletes, and validates payment methods', () => {
    service.create(method).subscribe();
    const create = http.expectOne('/api/payments');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual(method);
    create.flush(method);

    service.update('p1', method).subscribe();
    const update = http.expectOne('/api/payments/p1');
    expect(update.request.method).toBe('PUT');
    update.flush(method);

    service.delete('p1').subscribe();
    const remove = http.expectOne('/api/payments/p1');
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);

    service.validate('STRIPE', 'pm_card_visa').subscribe();
    const validate = http.expectOne('/api/payments/validate');
    expect(validate.request.method).toBe('POST');
    expect(validate.request.body).toEqual({ provider: 'STRIPE', accountIdentifier: 'pm_card_visa' });
    validate.flush({ valid: true });
  });
});
