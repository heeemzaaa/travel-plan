import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AdminLayoutComponent } from './admin-layout.component';
import { AuthService } from '../../services/auth.service';

describe('AdminLayoutComponent', () => {
  it('displays the signed-in email, toggles menu, and logs out', () => {
    const authService = { getUser: vi.fn().mockReturnValue({ email: 'admin@example.com' }), logout: vi.fn() };
    TestBed.configureTestingModule({
      imports: [AdminLayoutComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: authService },
      ],
    });
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate');
    const fixture = TestBed.createComponent(AdminLayoutComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const element = fixture.nativeElement as HTMLElement;

    expect(component.userEmail).toBe('admin@example.com');
    expect(element.textContent).toContain('admin@example.com');
    const menuButton = Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.trim() === 'Menu'
    );
    menuButton?.click();
    fixture.detectChanges();
    expect(component.menuOpen).toBe(true);

    Array.from(element.querySelectorAll('a')).find((link) => link.textContent?.includes('Travels'))?.click();
    expect(component.menuOpen).toBe(false);

    Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.trim() === 'Logout'
    )?.click();
    expect(authService.logout).toHaveBeenCalled();
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('uses an empty email when no user is stored', () => {
    TestBed.configureTestingModule({
      imports: [AdminLayoutComponent],
      providers: [
        { provide: AuthService, useValue: { getUser: () => null, logout: vi.fn() } },
        provideRouter([]),
      ],
    });
    expect(TestBed.createComponent(AdminLayoutComponent).componentInstance.userEmail).toBe('');
  });
});
