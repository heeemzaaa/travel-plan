import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { UsersComponent } from './users.component';
import { UserService } from '../../services/user.service';

describe('UsersComponent', () => {
  it('loads and displays users', () => {
    const mockUserService = {
      getAll: () =>
        of([
          {
            id: '1',
            email: 'admin@travelplan.local',
            fullName: 'System Admin',
            role: 'ROLE_ADMIN',
            active: true,
          },
        ]),
    };

    TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [{ provide: UserService, useValue: mockUserService }],
    });

    const fixture = TestBed.createComponent(UsersComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('System Admin');
    expect(text).toContain('admin@travelplan.local');
  });

  it('displays 403 error message when forbidden', () => {
    const mockUserService = {
      getAll: () => throwError(() => new HttpErrorResponse({ status: 403 })),
    };

    TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [{ provide: UserService, useValue: mockUserService }],
    });

    const fixture = TestBed.createComponent(UsersComponent);
    fixture.detectChanges();

    const alert = (fixture.nativeElement as HTMLElement).querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('403 Forbidden');
  });
});
