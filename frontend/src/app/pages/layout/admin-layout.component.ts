import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      <aside class="w-full md:w-64 bg-slate-900 text-white flex flex-col">
        <div class="p-5 flex items-center justify-between border-b border-slate-800">
          <span class="text-lg font-bold tracking-tight">Travel-Plan Admin</span>
          <button
            type="button"
            (click)="menuOpen = !menuOpen"
            class="md:hidden rounded px-2 py-1 text-sm bg-slate-800"
          >
            Menu
          </button>
        </div>

        <nav [class.hidden]="!menuOpen" class="md:block flex-1 p-4 space-y-1">
          <a
            routerLink="/users"
            routerLinkActive="bg-blue-600 text-white"
            (click)="menuOpen = false"
            class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Users
          </a>
          <a
            routerLink="/travels"
            routerLinkActive="bg-blue-600 text-white"
            (click)="menuOpen = false"
            class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Travels
          </a>
          <a
            routerLink="/payments"
            routerLinkActive="bg-blue-600 text-white"
            (click)="menuOpen = false"
            class="block rounded-lg px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
          >
            Payments
          </a>
        </nav>

        <div class="p-4 border-t border-slate-800 flex items-center justify-between gap-2">
          <span class="text-xs text-slate-400 truncate">{{ userEmail }}</span>
          <button
            type="button"
            (click)="logout()"
            class="rounded bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs text-slate-200 cursor-pointer"
          >
            Logout
          </button>
        </div>
      </aside>

      <main class="flex-1 p-4 md:p-8 overflow-x-auto">
        <router-outlet />
      </main>
    </div>
  `,
})
export class AdminLayoutComponent {
  menuOpen = false;
  userEmail = '';

  constructor(
    private authService: AuthService,
    private router: Router
  ) {
    this.userEmail = this.authService.getUser()?.email ?? '';
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
