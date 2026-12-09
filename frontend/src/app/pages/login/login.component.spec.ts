import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { LoginComponent } from './login.component';
import { AuthService } from '../../services/auth.service';

describe('LoginComponent', () => {
  let authService: { login: ReturnType<typeof vi.fn>; logout: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    authService = { login: vi.fn(), logout: vi.fn() };
    router = { navigate: vi.fn() };
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
      ],
    });
  });

  function createComponent() {
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('trims email and navigates to users after an admin login', () => {
    authService.login.mockReturnValue(of({ user: { role: 'ROLE_ADMIN' } }));
    const fixture = createComponent();
    const component = fixture.componentInstance;
    component.email = ' admin@example.com ';
    component.password = 'secret';

    component.onSubmit();

    expect(authService.login).toHaveBeenCalledWith('admin@example.com', 'secret');
    expect(router.navigate).toHaveBeenCalledWith(['/users']);
    expect(component.loading()).toBe(false);
    expect(component.errorMessage()).toBe('');
  });

  it('logs out non-admin users and displays an authorization message', () => {
    authService.login.mockReturnValue(of({ user: { role: 'ROLE_USER' } }));
    const component = createComponent().componentInstance;

    component.onSubmit();

    expect(authService.logout).toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
    expect(component.errorMessage()).toContain('403 Forbidden');
    expect(component.loading()).toBe(false);
  });

  it('displays login request failures and clears the loading state', () => {
    authService.login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    const fixture = createComponent();
    const component = fixture.componentInstance;
    component.email = 'unknown@example.com';

    component.onSubmit();
    fixture.detectChanges();

    expect(component.errorMessage()).toContain('401 Unauthorized');
    expect(component.loading()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent)
      .toContain('401 Unauthorized');
  });

  it('renders accessible email and password fields and submit button', () => {
    const element = createComponent().nativeElement as HTMLElement;
    expect(element.querySelector('input[type="email"]')).not.toBeNull();
    expect(element.querySelector('input[type="password"]')).not.toBeNull();
    expect(element.querySelector('button[type="submit"]')?.textContent).toContain('Sign In');
  });
});
