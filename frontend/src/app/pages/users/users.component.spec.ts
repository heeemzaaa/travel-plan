import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { HttpErrorResponse } from '@angular/common/http';
import { UsersComponent } from './users.component';
import { UserService } from '../../services/user.service';
import { User } from '../../models/types';

describe('UsersComponent', () => {
  let userService: {
    getAll: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  const users: User[] = [
    { id: '1', email: 'admin@travelplan.local', fullName: 'System Admin', role: 'ROLE_ADMIN', active: true },
    { id: '2', email: 'guest@travelplan.local', fullName: 'Guest', role: 'ROLE_USER', active: false },
  ];

  beforeEach(() => {
    userService = {
      getAll: vi.fn().mockReturnValue(of(users)),
      create: vi.fn().mockReturnValue(of(users[0])),
      update: vi.fn().mockReturnValue(of(users[0])),
      delete: vi.fn().mockReturnValue(of(void 0)),
    };
    TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [{ provide: UserService, useValue: userService }],
    });
  });

  function createComponent() {
    const fixture = TestBed.createComponent(UsersComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('loads and displays users and computes admin and active counts', () => {
    const fixture = createComponent();
    const component = fixture.componentInstance;
    const text = (fixture.nativeElement as HTMLElement).textContent;

    expect(text).toContain('System Admin');
    expect(text).toContain('admin@travelplan.local');
    expect(component.adminCount()).toBe(1);
    expect(component.activeCount()).toBe(1);
  });

  it('displays forbidden and other load errors', () => {
    userService.getAll.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 403 })));
    let fixture = createComponent();
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent)
      .toContain('403 Forbidden');

    TestBed.resetTestingModule();
    userService.getAll.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    TestBed.configureTestingModule({
      imports: [UsersComponent],
      providers: [{ provide: UserService, useValue: userService }],
    });
    fixture = createComponent();
    expect(fixture.componentInstance.errorMessage()).toContain('500');
  });

  it('opens a clean create form and clears prior errors', () => {
    const component = createComponent().componentInstance;
    component.errorMessage.set('old');

    component.openCreate();

    expect(component.editingId()).toBeNull();
    expect(component.showForm()).toBe(true);
    expect(component.form.role).toBe('ROLE_USER');
    expect(component.form.active).toBe(true);
    expect(component.errorMessage()).toBe('');
  });

  it('loads selected user into edit form without carrying over the password', () => {
    const component = createComponent().componentInstance;

    component.openEdit(users[0]);

    expect(component.editingId()).toBe('1');
    expect(component.form.email).toBe('admin@travelplan.local');
    expect(component.form.password).toBe('');
    expect(component.form.role).toBe('ROLE_ADMIN');
  });

  it('renders user editor and wires add, edit, and cancel controls', () => {
    const fixture = createComponent();
    const element = fixture.nativeElement as HTMLElement;
    const addButton = Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Add User')
    );
    addButton?.click();
    fixture.detectChanges();
    expect(element.querySelector('input[name="fullName"]')).not.toBeNull();
    expect(element.querySelector('input[name="email"]')).not.toBeNull();
    expect(element.querySelector('input[name="password"]')).not.toBeNull();

    Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Cancel')?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.showForm()).toBe(false);

    Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Edit')?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.editingId()).toBe('1');
    expect(element.querySelector('input[name="password"]')?.getAttribute('required')).toBeNull();
  });

  it('renders the empty users state', () => {
    userService.getAll.mockReturnValue(of([]));
    const fixture = createComponent();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No users found.');
    expect(fixture.componentInstance.adminCount()).toBe(0);
    expect(fixture.componentInstance.activeCount()).toBe(0);
  });

  it('creates a user and reloads after success', () => {
    const component = createComponent().componentInstance;
    component.openCreate();
    component.form = {
      email: 'new@example.com', password: 'secret123', fullName: 'New User', role: 'ROLE_USER', active: true,
    };
    const callsBefore = userService.getAll.mock.calls.length;

    component.saveUser();

    expect(userService.create).toHaveBeenCalledWith(component.form);
    expect(component.showForm()).toBe(false);
    expect(userService.getAll).toHaveBeenCalledTimes(callsBefore + 1);
  });

  it('updates user and omits blank password from the request', () => {
    const component = createComponent().componentInstance;
    component.openEdit(users[0]);

    component.saveUser();

    expect(userService.update).toHaveBeenCalledWith('1', {
      email: 'admin@travelplan.local', fullName: 'System Admin', role: 'ROLE_ADMIN', active: true,
    });
  });

  it('shows save errors', () => {
    userService.create.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));
    const component = createComponent().componentInstance;
    component.saveUser();
    expect(component.errorMessage()).toContain('409');
  });

  it('deletes user and reloads on success', () => {
    const component = createComponent().componentInstance;
    const callsBefore = userService.getAll.mock.calls.length;
    component.deleteUser('1');
    expect(userService.delete).toHaveBeenCalledWith('1');
    expect(userService.getAll).toHaveBeenCalledTimes(callsBefore + 1);
  });

  it('shows delete errors', () => {
    userService.delete.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    const component = createComponent().componentInstance;
    component.deleteUser('missing');
    expect(component.errorMessage()).toContain('404');
  });
});
