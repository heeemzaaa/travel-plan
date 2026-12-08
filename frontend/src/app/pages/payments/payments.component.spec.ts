import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { PaymentsComponent } from './payments.component';
import { PaymentService } from '../../services/payment.service';
import { UserService } from '../../services/user.service';
import { PaymentMethod, User } from '../../models/types';

describe('PaymentsComponent', () => {
  let paymentService: {
    getAll: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
    validate: ReturnType<typeof vi.fn>;
  };
  let userService: { getAll: ReturnType<typeof vi.fn> };

  const payment: PaymentMethod = {
    id: 'p1',
    userId: 'u1',
    provider: 'PAYPAL',
    accountIdentifier: 'buyer@example.com',
    label: 'Main',
    default: true,
    status: 'ACTIVE',
  };
  const user: User = {
    id: 'u1',
    email: 'buyer@example.com',
    fullName: 'Buyer',
    role: 'ROLE_USER',
    active: true,
  };

  beforeEach(() => {
    paymentService = {
      getAll: vi.fn().mockReturnValue(of([payment])),
      create: vi.fn().mockReturnValue(of(payment)),
      update: vi.fn().mockReturnValue(of(payment)),
      delete: vi.fn().mockReturnValue(of(void 0)),
      validate: vi.fn().mockReturnValue(of({ valid: true, mode: 'SANDBOX', message: 'validated' })),
    };
    userService = { getAll: vi.fn().mockReturnValue(of([user])) };
    TestBed.configureTestingModule({
      imports: [PaymentsComponent],
      providers: [
        { provide: PaymentService, useValue: paymentService },
        { provide: UserService, useValue: userService },
      ],
    });
  });

  function createComponent() {
    const fixture = TestBed.createComponent(PaymentsComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('loads and displays payments, counts providers, and resolves user email', () => {
    const fixture = createComponent();
    const component = fixture.componentInstance;

    expect(component.payments()).toEqual([payment]);
    expect(component.users()).toEqual([user]);
    expect(component.paypalCount()).toBe(1);
    expect(component.stripeCount()).toBe(0);
    expect(component.getUserEmail('u1')).toBe('buyer@example.com');
    expect(component.getUserEmail('missing')).toBe('missing');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('buyer@example.com');
  });

  it('shows load errors from the data services', () => {
    userService.getAll.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    paymentService.getAll.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));

    expect(createComponent().componentInstance.errorMessage()).toContain('500');
  });

  it('opens a clean create form and resets messages', () => {
    const component = createComponent().componentInstance;
    component.errorMessage.set('old error');
    component.validationMessage.set('old validation');

    component.openCreate();

    expect(component.editingId()).toBeNull();
    expect(component.showForm()).toBe(true);
    expect(component.form.provider).toBe('PAYPAL');
    expect(component.form.status).toBe('ACTIVE');
    expect(component.errorMessage()).toBe('');
    expect(component.validationMessage()).toBe('');
  });

  it('opens edit form with a copy of the selected payment method', () => {
    const component = createComponent().componentInstance;
    component.openEdit(payment);
    component.form.label = 'changed';

    expect(component.editingId()).toBe('p1');
    expect(component.showForm()).toBe(true);
    expect(payment.label).toBe('Main');
  });

  it('validates sandbox input and renders the successful response', () => {
    const component = createComponent().componentInstance;
    component.form = { ...payment };

    component.validateSandbox();

    expect(paymentService.validate).toHaveBeenCalledWith('PAYPAL', 'buyer@example.com');
    expect(component.validationMessage()).toContain('SANDBOX: validated (valid=true)');
  });

  it('shows sandbox validation errors', () => {
    paymentService.validate.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 400 })));
    const component = createComponent().componentInstance;

    component.validateSandbox();

    expect(component.errorMessage()).toContain('400');
  });

  it('creates a payment and reloads data after success', () => {
    const component = createComponent().componentInstance;
    component.openCreate();
    component.form = { ...payment };
    const loadCalls = paymentService.getAll.mock.calls.length;

    component.savePayment();

    expect(paymentService.create).toHaveBeenCalledWith(component.form);
    expect(component.showForm()).toBe(false);
    expect(paymentService.getAll).toHaveBeenCalledTimes(loadCalls + 1);
  });

  it('updates an existing payment and reports save errors', () => {
    const component = createComponent().componentInstance;
    component.openEdit(payment);
    paymentService.update.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));

    component.savePayment();

    expect(paymentService.update).toHaveBeenCalledWith('p1', component.form);
    expect(component.errorMessage()).toContain('409');
  });

  it('deletes a payment and reloads the list', () => {
    const component = createComponent().componentInstance;
    const loadCalls = paymentService.getAll.mock.calls.length;

    component.deletePayment('p1');

    expect(paymentService.delete).toHaveBeenCalledWith('p1');
    expect(paymentService.getAll).toHaveBeenCalledTimes(loadCalls + 1);
  });

  it('shows delete errors', () => {
    paymentService.delete.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    const component = createComponent().componentInstance;

    component.deletePayment('missing');

    expect(component.errorMessage()).toContain('404');
  });

  it('wires add and cancel buttons to form visibility', () => {
    const fixture = createComponent();
    const element = fixture.nativeElement as HTMLElement;
    const addButton = Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Add Payment Method')
    );
    addButton?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.showForm()).toBe(true);

    const cancelButton = Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Cancel')
    );
    cancelButton?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.showForm()).toBe(false);
  });

  it('wires sandbox validation and row edit and delete buttons', () => {
    const fixture = createComponent();
    const element = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(element.querySelectorAll('button'));

    buttons.find((button) => button.textContent?.trim() === 'Edit')?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.editingId()).toBe('p1');
    expect(element.querySelector('input[name="accountIdentifier"]')).not.toBeNull();

    Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Validate Sandbox'))?.click();
    fixture.detectChanges();
    expect(paymentService.validate).toHaveBeenCalled();

    Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Delete')?.click();
    fixture.detectChanges();
    expect(paymentService.delete).toHaveBeenCalledWith('p1');
  });

  it('renders the empty payment list state', () => {
    paymentService.getAll.mockReturnValue(of([]));
    const fixture = createComponent();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No payment methods found.');
    expect(fixture.componentInstance.paypalCount()).toBe(0);
    expect(fixture.componentInstance.stripeCount()).toBe(0);
  });
});
