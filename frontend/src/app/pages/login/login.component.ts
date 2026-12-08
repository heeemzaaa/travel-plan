import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { formatApiError } from '../../utils/error.helper';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-sky-950 to-indigo-950 px-4">
      <div class="w-full max-w-md bg-white/95 backdrop-blur rounded-2xl shadow-2xl border border-white/20 p-8">
        <div class="flex items-center gap-3 mb-6">
          <div class="h-11 w-11 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-md">
            TP
          </div>
          <div>
            <h1 class="text-xl font-bold text-slate-900 tracking-tight">Travel-Plan Hub</h1>
            <p class="text-xs text-slate-500">Administrator Operations Portal</p>
          </div>
        </div>

        @if (errorMessage()) {
          <div role="alert" class="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700">
            {{ errorMessage() }}
          </div>
        }

        <form (ngSubmit)="onSubmit()" class="space-y-4">
          <div>
            <label for="email" class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Admin Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              [(ngModel)]="email"
              placeholder="admin@travelplan.local"
              class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label for="password" class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              [(ngModel)]="password"
              placeholder="••••••••"
              class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <button
            type="submit"
            [disabled]="loading()"
            class="w-full rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 text-white py-2.5 text-sm font-semibold shadow-md hover:from-sky-500 hover:to-indigo-500 disabled:opacity-50 transition cursor-pointer"
          >
            {{ loading() ? 'Signing in...' : 'Sign In to Dashboard' }}
          </button>
        </form>
      </div>
    </div>
  `,
})
export class LoginComponent {
  email = '';
  password = '';
  loading = signal(false);
  errorMessage = signal('');

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  onSubmit(): void {
    this.errorMessage.set('');
    this.loading.set(true);

    this.authService.login(this.email.trim(), this.password).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.user.role !== 'ROLE_ADMIN') {
          this.authService.logout();
          this.errorMessage.set('403 Forbidden — Admin role is required to access the dashboard.');
          return;
        }
        this.router.navigate(['/users']);
      },
      error: (err) => {
        this.loading.set(false);
        this.errorMessage.set(formatApiError(err));
      },
    });
  }
}
