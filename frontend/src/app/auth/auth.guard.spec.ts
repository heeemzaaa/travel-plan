import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { authGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';

describe('authGuard', () => {
  let authService: { isAuthenticated: ReturnType<typeof vi.fn>; isAdmin: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    authService = { isAuthenticated: vi.fn(), isAdmin: vi.fn() };
    router = { navigate: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
      ],
    });
  });

  it('allows authenticated administrators', () => {
    authService.isAuthenticated.mockReturnValue(true);
    authService.isAdmin.mockReturnValue(true);

    const result = TestBed.runInInjectionContext(() => authGuard({} as never, {} as never));

    expect(result).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('redirects unauthenticated users and non-admins to login', () => {
    authService.isAuthenticated.mockReturnValue(false);
    expect(TestBed.runInInjectionContext(() => authGuard({} as never, {} as never))).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);

    router.navigate.mockClear();
    authService.isAuthenticated.mockReturnValue(true);
    authService.isAdmin.mockReturnValue(false);
    expect(TestBed.runInInjectionContext(() => authGuard({} as never, {} as never))).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
