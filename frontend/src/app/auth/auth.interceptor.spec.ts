import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { authInterceptor } from './auth.interceptor';
import { AuthService } from '../services/auth.service';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: { getToken: ReturnType<typeof vi.fn>; logout: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    authService = { getToken: vi.fn().mockReturnValue(null), logout: vi.fn() };
    router = { navigate: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('adds a bearer header when a token exists', () => {
    authService.getToken.mockReturnValue('jwt-token');
    http.get('/api/users').subscribe();
    const request = httpMock.expectOne('/api/users');
    expect(request.request.headers.get('Authorization')).toBe('Bearer jwt-token');
    request.flush([]);
  });

  it('passes requests through without an authorization header when no token exists', () => {
    http.get('/api/users').subscribe();
    const request = httpMock.expectOne('/api/users');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush([]);
  });

  it('clears session and redirects for a non-login 401 response', () => {
    let receivedError: unknown;
    http.get('/api/users').subscribe({ error: (error) => (receivedError = error) });
    httpMock.expectOne('/api/users').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(receivedError).toBeInstanceOf(HttpErrorResponse);
    expect(authService.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('does not clear session on login 401 or redirect on other errors', () => {
    http.post('/api/auth/login', {}).subscribe({ error: () => undefined });
    httpMock.expectOne('/api/auth/login').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(authService.logout).not.toHaveBeenCalled();

    http.get('/api/users').subscribe({ error: () => undefined });
    httpMock.expectOne('/api/users').flush({}, { status: 403, statusText: 'Forbidden' });
    expect(authService.logout).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
