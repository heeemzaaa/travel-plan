import { Component, OnInit } from '@angular/core';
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
    <div class="max-w-5xl mx-auto space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Users Management</h1>
          <p class="text-sm text-slate-500">Manage administrator and traveler accounts</p>
        </div>
        <button
          type="button"
          (click)="openCreate()"
          class="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 cursor-pointer"
        >
          + Add User
        </button>
      </div>

      @if (errorMessage) {
        <div role="alert" class="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {{ errorMessage }}
        </div>
      }

      @if (showForm) {
        <form (ngSubmit)="saveUser()" class="bg-white rounded-xl shadow-sm p-6 space-y-4">
          <h2 class="text-lg font-semibold text-slate-800">
            {{ editingId ? 'Edit User' : 'Create User' }}
          </h2>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input
                name="fullName"
                required
                [(ngModel)]="form.fullName"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                name="email"
                type="email"
                required
                [(ngModel)]="form.email"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">
                Password {{ editingId ? '(leave blank to keep current)' : '' }}
              </label>
              <input
                name="password"
                type="password"
                [required]="!editingId"
                [(ngModel)]="form.password"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Role</label>
              <select
                name="role"
                [(ngModel)]="form.role"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="ROLE_USER">ROLE_USER</option>
                <option value="ROLE_ADMIN">ROLE_ADMIN</option>
              </select>
            </div>
          </div>

          <label class="inline-flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="active" [(ngModel)]="form.active" />
            Active account
          </label>

          <div class="flex gap-2">
            <button
              type="submit"
              class="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              (click)="showForm = false"
              class="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      }

      <div class="bg-white rounded-xl shadow-sm overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th class="px-4 py-3 font-medium">Name</th>
              <th class="px-4 py-3 font-medium">Email</th>
              <th class="px-4 py-3 font-medium">Role</th>
              <th class="px-4 py-3 font-medium">Status</th>
              <th class="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (user of users; track user.id) {
              <tr class="hover:bg-slate-50">
                <td class="px-4 py-3 font-medium text-slate-900">{{ user.fullName }}</td>
                <td class="px-4 py-3 text-slate-600">{{ user.email }}</td>
                <td class="px-4 py-3">
                  <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {{ user.role }}
                  </span>
                </td>
                <td class="px-4 py-3">
                  <span
                    [class]="user.active ? 'text-green-700 bg-green-50' : 'text-slate-600 bg-slate-100'"
                    class="rounded-full px-2.5 py-0.5 text-xs font-medium"
                  >
                    {{ user.active ? 'Active' : 'Inactive' }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    (click)="openEdit(user)"
                    class="text-blue-600 hover:underline text-xs font-medium cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    (click)="deleteUser(user.id)"
                    class="text-red-600 hover:underline text-xs font-medium cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="5" class="px-4 py-8 text-center text-slate-500">No users found.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class UsersComponent implements OnInit {
  users: User[] = [];
  errorMessage = '';
  showForm = false;
  editingId: string | null = null;
  form: UserRequest = this.emptyForm();

  constructor(private userService: UserService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.userService.getAll().subscribe({
      next: (data) => (this.users = data),
      error: (err) => (this.errorMessage = formatApiError(err)),
    });
  }

  openCreate(): void {
    this.editingId = null;
    this.form = this.emptyForm();
    this.errorMessage = '';
    this.showForm = true;
  }

  openEdit(user: User): void {
    this.editingId = user.id;
    this.form = {
      email: user.email,
      password: '',
      fullName: user.fullName,
      role: user.role as Role,
      active: user.active,
    };
    this.errorMessage = '';
    this.showForm = true;
  }

  saveUser(): void {
    this.errorMessage = '';
    const payload: UserRequest = { ...this.form };
    if (this.editingId && !payload.password) {
      delete payload.password;
    }

    const req$ = this.editingId
      ? this.userService.update(this.editingId, payload)
      : this.userService.create(payload);

    req$.subscribe({
      next: () => {
        this.showForm = false;
        this.loadUsers();
      },
      error: (err) => (this.errorMessage = formatApiError(err)),
    });
  }

  deleteUser(id: string): void {
    this.errorMessage = '';
    this.userService.delete(id).subscribe({
      next: () => this.loadUsers(),
      error: (err) => (this.errorMessage = formatApiError(err)),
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
