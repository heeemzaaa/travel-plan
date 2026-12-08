import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('stores token and admin user on login and clears on logout', () => {
    service.login('admin@travelplan.local', 'Secret123!').subscribe((res) => {
      expect(res.token).toBe('jwt-token');
    });

    const req = httpMock.expectOne('/api/auth/login');
    expect(req.request.method).toBe('POST');
    req.flush({
      token: 'jwt-token',
      tokenType: 'Bearer',
      expiresIn: 3600,
      user: {
        id: 'u1',
        email: 'admin@travelplan.local',
        fullName: 'Admin',
        role: 'ROLE_ADMIN',
        active: true,
      },
    });

    expect(service.isAuthenticated()).toBe(true);
    expect(service.isAdmin()).toBe(true);

    service.logout();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.getUser()).toBeNull();
  });

  it('handles missing and malformed cached users safely', () => {
    expect(service.getToken()).toBeNull();
    expect(service.getUser()).toBeNull();
    localStorage.setItem('travel_plan_user', '{invalid-json');
    expect(service.getUser()).toBeNull();
    expect(service.isAdmin()).toBe(false);
  });
});
