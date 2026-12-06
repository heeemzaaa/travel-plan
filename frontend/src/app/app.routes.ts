import { Routes } from '@angular/router';
import { authGuard } from './auth/auth.guard';
import { LoginComponent } from './pages/login/login.component';
import { AdminLayoutComponent } from './pages/layout/admin-layout.component';
import { UsersComponent } from './pages/users/users.component';
import { TravelsComponent } from './pages/travels/travels.component';
import { PaymentsComponent } from './pages/payments/payments.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: '',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'users', pathMatch: 'full' },
      { path: 'users', component: UsersComponent },
      { path: 'travels', component: TravelsComponent },
      { path: 'payments', component: PaymentsComponent },
    ],
  },
  { path: '**', redirectTo: 'users' },
];
