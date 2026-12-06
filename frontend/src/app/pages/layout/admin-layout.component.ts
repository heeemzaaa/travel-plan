import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="min-h-screen bg-slate-50 flex flex-col md:flex-row">
      <aside class="w-full md:w-64 bg-slate-950 text-white flex flex-col shrink-0">
        <div class="p-5 flex items-center justify-between border-b border-slate-800/80">
          <div class="flex items-center gap-2.5">
            <div class="h-9 w-9 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center font-bold text-sm">
              TP
            </div>
            <div>
              <div class="text-sm font-bold tracking-tight">Travel-Plan</div>
              <div class="text-[11px] text-sky-400">Admin Console</div>
            </div>
          </div>
          <button
            type="button"
            (click)="menuOpen = !menuOpen"
            class="md:hidden rounded-lg px-2.5 py-1 text-xs font-medium bg-slate-800 text-slate-200"
          >
            Menu
          </button>
        </div>

        <nav [class.hidden]="!menuOpen" class="md:block flex-1 p-4 space-y-1.5">
          <a
            routerLink="/users"
            routerLinkActive="bg-sky-500/20 text-sky-300 border border-sky-500/30"
            (click)="menuOpen = false"
            class="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition"
          >
            <span>Users</span>
          </a>
          <a
            routerLink="/travels"
            routerLinkActive="bg-sky-500/20 text-sky-300 border border-sky-500/30"
            (click)="menuOpen = false"
            class="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition"
          >
            <span>Travels</span>
          </a>
          <a
            routerLink="/payments"
            routerLinkActive="bg-sky-500/20 text-sky-300 border border-sky-500/30"
            (click)="menuOpen = false"
            class="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-300 hover:bg-slate-900 hover:text-white transition"
          >
            <span>Payments</span>
          </a>
        </nav>

        <div class="p-4 border-t border-slate-800/80 flex items-center justify-between gap-2 bg-slate-900/50">
          <div class="min-w-0">
            <div class="text-[11px] uppercase tracking-wider text-slate-500">Signed in</div>
            <div class="text-xs text-slate-200 truncate">{{ userEmail }}</div>
          </div>
          <button
            type="button"
            (click)="logout()"
            class="rounded-lg bg-slate-800 hover:bg-red-600/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition cursor-pointer"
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
