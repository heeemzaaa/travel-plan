import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { UserService } from './user.service';
import { User, UserRequest } from '../models/types';

describe('UserService', () => {
  let service: UserService;
  let http: HttpTestingController;
  const user: User = {
    id: 'u1', email: 'member@example.com', fullName: 'Member', role: 'ROLE_USER', active: true,
  };
  const request: UserRequest = {
    email: user.email, fullName: user.fullName, role: user.role, active: user.active,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(UserService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets all users', () => {
    service.getAll().subscribe();
    const request = http.expectOne('/api/users');
    expect(request.request.method).toBe('GET');
    request.flush([user]);
  });

  it('creates, updates, and deletes users', () => {
    service.create(request).subscribe();
    const create = http.expectOne('/api/users');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual(request);
    create.flush(user);

    service.update('u1', request).subscribe();
    const update = http.expectOne('/api/users/u1');
    expect(update.request.method).toBe('PUT');
    update.flush(user);

    service.delete('u1').subscribe();
    const remove = http.expectOne('/api/users/u1');
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });
});
