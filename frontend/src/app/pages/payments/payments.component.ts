import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PaymentService } from '../../services/payment.service';
import { UserService } from '../../services/user.service';
import { PaymentMethod, User } from '../../models/types';
import { formatApiError } from '../../utils/error.helper';

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-5xl mx-auto space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900">Payments Management</h1>
          <p class="text-sm text-slate-500">Manage Stripe & PayPal sandbox payment methods linked to users</p>
        </div>
        <button
          type="button"
          (click)="openCreate()"
          class="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 cursor-pointer"
        >
          + Add Payment Method
        </button>
      </div>

      @if (errorMessage) {
        <div role="alert" class="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {{ errorMessage }}
        </div>
      }

      @if (validationMessage) {
        <div class="rounded-lg bg-blue-50 border border-blue-200 p-3 text-sm text-blue-800">
          {{ validationMessage }}
        </div>
      }

      @if (showForm) {
        <form (ngSubmit)="savePayment()" class="bg-white rounded-xl shadow-sm p-6 space-y-4">
          <h2 class="text-lg font-semibold text-slate-800">
            {{ editingId ? 'Edit Payment Method' : 'Add Payment Method' }}
          </h2>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">User</label>
              <select
                name="userId"
                required
                [(ngModel)]="form.userId"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Select a user...</option>
                @for (u of users; track u.id) {
                  <option [value]="u.id">{{ u.fullName }} ({{ u.email }})</option>
                }
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Provider</label>
              <select
                name="provider"
                [(ngModel)]="form.provider"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="STRIPE">STRIPE</option>
                <option value="PAYPAL">PAYPAL</option>
              </select>
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">
                Account Identifier (Stripe: pm_... / PayPal: email or PAYID-...)
              </label>
              <input
                name="accountIdentifier"
                required
                [(ngModel)]="form.accountIdentifier"
                placeholder="pm_card_visa or buyer@paypal.com"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Label</label>
              <input
                name="label"
                [(ngModel)]="form.label"
                placeholder="Corporate Card"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Status</label>
              <select
                name="status"
                [(ngModel)]="form.status"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="REVOKED">REVOKED</option>
              </select>
            </div>
          </div>

          <label class="inline-flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="default" [(ngModel)]="form.default" />
            Default payment method
          </label>

          <div class="flex flex-wrap gap-2">
            <button
              type="submit"
              class="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              (click)="validateSandbox()"
              class="rounded-lg border border-blue-300 px-4 py-2 text-sm text-blue-700 hover:bg-blue-50 cursor-pointer"
            >
              Validate Sandbox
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
              <th class="px-4 py-3 font-medium">User</th>
              <th class="px-4 py-3 font-medium">Provider</th>
              <th class="px-4 py-3 font-medium">Identifier</th>
              <th class="px-4 py-3 font-medium">Label</th>
              <th class="px-4 py-3 font-medium">Status</th>
              <th class="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (pm of payments; track pm.id) {
              <tr class="hover:bg-slate-50">
                <td class="px-4 py-3 text-slate-700">{{ getUserEmail(pm.userId) }}</td>
                <td class="px-4 py-3 font-medium text-slate-900">{{ pm.provider }}</td>
                <td class="px-4 py-3 text-slate-600">{{ pm.accountIdentifier }}</td>
                <td class="px-4 py-3 text-slate-600">{{ pm.label || '—' }}</td>
                <td class="px-4 py-3">
                  <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                    {{ pm.status }}
                  </span>
                </td>
                <td class="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    (click)="openEdit(pm)"
                    class="text-blue-600 hover:underline text-xs font-medium cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    (click)="deletePayment(pm.id!)"
                    class="text-red-600 hover:underline text-xs font-medium cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="px-4 py-8 text-center text-slate-500">No payment methods found.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class PaymentsComponent implements OnInit {
  payments: PaymentMethod[] = [];
  users: User[] = [];
  errorMessage = '';
  validationMessage = '';
  showForm = false;
  editingId: string | null = null;
  form: PaymentMethod = this.emptyForm();

  constructor(
    private paymentService: PaymentService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.userService.getAll().subscribe({
      next: (data) => (this.users = data),
      error: (err) => (this.errorMessage = formatApiError(err)),
    });
    this.paymentService.getAll().subscribe({
      next: (data) => (this.payments = data),
      error: (err) => (this.errorMessage = formatApiError(err)),
    });
  }

  openCreate(): void {
    this.editingId = null;
    this.form = this.emptyForm();
    this.errorMessage = '';
    this.validationMessage = '';
    this.showForm = true;
  }

  openEdit(pm: PaymentMethod): void {
    this.editingId = pm.id ?? null;
    this.form = { ...pm };
    this.errorMessage = '';
    this.validationMessage = '';
    this.showForm = true;
  }

  validateSandbox(): void {
    this.errorMessage = '';
    this.validationMessage = '';
    this.paymentService.validate(this.form.provider, this.form.accountIdentifier).subscribe({
      next: (res) => (this.validationMessage = `${res.mode}: ${res.message} (valid=${res.valid})`),
      error: (err) => (this.errorMessage = formatApiError(err)),
    });
  }

  savePayment(): void {
    this.errorMessage = '';
    const req$ = this.editingId
      ? this.paymentService.update(this.editingId, this.form)
      : this.paymentService.create(this.form);

    req$.subscribe({
      next: () => {
        this.showForm = false;
        this.loadData();
      },
      error: (err) => (this.errorMessage = formatApiError(err)),
    });
  }

  deletePayment(id: string): void {
    this.errorMessage = '';
    this.paymentService.delete(id).subscribe({
      next: () => this.loadData(),
      error: (err) => (this.errorMessage = formatApiError(err)),
    });
  }

  getUserEmail(userId: string): string {
    return this.users.find((u) => u.id === userId)?.email ?? userId;
  }

  private emptyForm(): PaymentMethod {
    return {
      userId: '',
      provider: 'PAYPAL',
      accountIdentifier: '',
      label: '',
      default: false,
      status: 'ACTIVE',
    };
  }
}
