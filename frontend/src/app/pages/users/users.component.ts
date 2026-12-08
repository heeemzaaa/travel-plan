import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../services/user.service';
import { Role, User, UserRequest } from '../../models/types';
import { formatApiError } from '../../utils/error.helper';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-6xl mx-auto space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 tracking-tight">Users Management</h1>
          <p class="text-sm text-slate-500">Manage administrator and traveler accounts</p>
        </div>
        <button
          type="button"
          (click)="openCreate()"
          class="rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 text-white px-4 py-2.5 text-sm font-semibold shadow-sm hover:from-sky-500 hover:to-indigo-500 transition cursor-pointer"
        >
          + Add User
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Users</div>
          <div class="mt-1 text-2xl font-bold text-slate-900">{{ users().length }}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Administrators</div>
          <div class="mt-1 text-2xl font-bold text-sky-600">{{ adminCount() }}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Accounts</div>
          <div class="mt-1 text-2xl font-bold text-emerald-600">{{ activeCount() }}</div>
        </div>
      </div>

      @if (errorMessage()) {
        <div role="alert" class="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
          {{ errorMessage() }}
        </div>
      }

      @if (showForm()) {
        <form (ngSubmit)="saveUser()" class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 class="text-lg font-semibold text-slate-800">
            {{ editingId() ? 'Edit User' : 'Create User' }}
          </h2>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">Full Name</label>
              <input
                name="fullName"
                required
                [(ngModel)]="form.fullName"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">Email</label>
              <input
                name="email"
                type="email"
                required
                [(ngModel)]="form.email"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Password {{ editingId() ? '(leave blank to keep current)' : '' }}
              </label>
              <input
                name="password"
                type="password"
                [required]="!editingId()"
                [(ngModel)]="form.password"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">Role</label>
              <select
                name="role"
                [(ngModel)]="form.role"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="ROLE_USER">ROLE_USER</option>
                <option value="ROLE_ADMIN">ROLE_ADMIN</option>
              </select>
            </div>
          </div>

          <label class="inline-flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="active" [(ngModel)]="form.active" class="rounded" />
            Active account
          </label>

          <div class="flex gap-2">
            <button
              type="submit"
              class="rounded-xl bg-sky-600 text-white px-4 py-2 text-sm font-medium hover:bg-sky-700 cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              (click)="showForm.set(false)"
              class="rounded-xl border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      }

      <div class="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50/80 border-b border-slate-200 text-slate-500 text-xs uppercase tracking-wider">
            <tr>
              <th class="px-5 py-3.5 font-semibold">Name</th>
              <th class="px-5 py-3.5 font-semibold">Email</th>
              <th class="px-5 py-3.5 font-semibold">Role</th>
              <th class="px-5 py-3.5 font-semibold">Status</th>
              <th class="px-5 py-3.5 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (user of users(); track user.id) {
              <tr class="hover:bg-sky-50/40 transition">
                <td class="px-5 py-3.5 font-medium text-slate-900">{{ user.fullName }}</td>
                <td class="px-5 py-3.5 text-slate-600">{{ user.email }}</td>
                <td class="px-5 py-3.5">
                  <span
                    [class]="user.role === 'ROLE_ADMIN' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-100 text-slate-700 border-slate-200'"
                    class="rounded-full border px-2.5 py-0.5 text-xs font-medium"
                  >
                    {{ user.role }}
                  </span>
                </td>
                <td class="px-5 py-3.5">
                  <span
                    [class]="user.active ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-slate-600 bg-slate-100 border-slate-200'"
                    class="rounded-full border px-2.5 py-0.5 text-xs font-medium"
                  >
                    {{ user.active ? 'Active' : 'Inactive' }}
                  </span>
                </td>
                <td class="px-5 py-3.5 text-right space-x-3">
                  <button
                    type="button"
                    (click)="openEdit(user)"
                    class="text-sky-600 hover:text-sky-800 text-xs font-semibold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    (click)="deleteUser(user.id)"
                    class="text-red-600 hover:text-red-800 text-xs font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="px-5 py-10 text-center text-slate-400">No users found.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class UsersComponent implements OnInit {
  users = signal<User[]>([]);
  errorMessage = signal('');
  showForm = signal(false);
  editingId = signal<string | null>(null);
  form: UserRequest = this.emptyForm();

  adminCount = computed(() => this.users().filter((u) => u.role === 'ROLE_ADMIN').length);
  activeCount = computed(() => this.users().filter((u) => u.active).length);

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.userService.getAll().subscribe({
      next: (data) => this.users.set(data),
      error: (err) => this.errorMessage.set(formatApiError(err)),
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form = this.emptyForm();
    this.errorMessage.set('');
    this.showForm.set(true);
  }

  openEdit(user: User): void {
    this.editingId.set(user.id);
    this.form = {
      email: user.email,
      password: '',
      fullName: user.fullName,
      role: user.role as Role,
      active: user.active,
    };
    this.errorMessage.set('');
    this.showForm.set(true);
  }

  saveUser(): void {
    this.errorMessage.set('');
    const currentId = this.editingId();
    const payload: UserRequest = { ...this.form };
    if (currentId && !payload.password) {
      delete payload.password;
    }

    const req$ = currentId
      ? this.userService.update(currentId, payload)
      : this.userService.create(payload);

    req$.subscribe({
      next: () => {
        this.showForm.set(false);
        this.loadUsers();
      },
      error: (err) => this.errorMessage.set(formatApiError(err)),
    });
  }

  deleteUser(id: string): void {
    this.errorMessage.set('');
    this.userService.delete(id).subscribe({
      next: () => this.loadUsers(),
      error: (err) => this.errorMessage.set(formatApiError(err)),
    });
  }

  private emptyForm(): UserRequest {
    return {
      email: '',
      password: '',
      fullName: '',
      role: 'ROLE_USER',
      active: true,
    };
  }
}
