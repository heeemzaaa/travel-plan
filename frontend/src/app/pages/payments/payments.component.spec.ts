import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { PaymentsComponent } from './payments.component';
import { PaymentService } from '../../services/payment.service';
import { UserService } from '../../services/user.service';

describe('PaymentsComponent', () => {
  it('loads and displays payment methods linked to users', () => {
    const mockUserService = {
      getAll: () =>
        of([
          {
            id: 'u1',
            email: 'traveler@travelplan.local',
            fullName: 'Jane Doe',
            role: 'ROLE_USER',
            active: true,
          },
        ]),
    };
    const mockPaymentService = {
      getAll: () =>
        of([
          {
            id: 'p1',
            userId: 'u1',
            provider: 'PAYPAL',
            accountIdentifier: 'buyer@paypal.com',
            label: 'PayPal Sandbox',
            default: true,
            status: 'ACTIVE',
          },
        ]),
    };

    TestBed.configureTestingModule({
      imports: [PaymentsComponent],
      providers: [
        { provide: UserService, useValue: mockUserService },
        { provide: PaymentService, useValue: mockPaymentService },
      ],
    });

    const fixture = TestBed.createComponent(PaymentsComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('traveler@travelplan.local');
    expect(text).toContain('PAYPAL');
    expect(text).toContain('buyer@paypal.com');
  });
});
