import { routes } from './app.routes';
import { authGuard } from './auth/auth.guard';
import { LoginComponent } from './pages/login/login.component';
import { UsersComponent } from './pages/users/users.component';
import { TravelsComponent } from './pages/travels/travels.component';
import { PaymentsComponent } from './pages/payments/payments.component';

describe('application routes', () => {
  it('exposes login and protects the admin dashboard routes', () => {
    expect(routes.find((route) => route.path === 'login')?.component).toBe(LoginComponent);
    const dashboard = routes.find((route) => route.path === '');
    expect(dashboard?.canActivate).toContain(authGuard);
    expect(dashboard?.children?.map((route) => route.path)).toEqual(['', 'users', 'travels', 'payments']);
    expect(dashboard?.children?.map((route) => route.component)).toEqual([
      undefined, UsersComponent, TravelsComponent, PaymentsComponent,
    ]);
    expect(routes.find((route) => route.path === '**')?.redirectTo).toBe('users');
  });
});
