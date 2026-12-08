import { Component, OnInit, computed, signal } from '@angular/core';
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
    <div class="max-w-6xl mx-auto space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 tracking-tight">Payments Management</h1>
          <p class="text-sm text-slate-500">Manage Stripe & PayPal sandbox payment methods linked to users</p>
        </div>
        <button
          type="button"
          (click)="openCreate()"
          class="rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 text-white px-4 py-2.5 text-sm font-semibold shadow-sm hover:from-sky-500 hover:to-indigo-500 transition cursor-pointer"
        >
          + Add Payment Method
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Methods</div>
          <div class="mt-1 text-2xl font-bold text-slate-900">{{ payments().length }}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">PayPal</div>
          <div class="mt-1 text-2xl font-bold text-sky-600">{{ paypalCount() }}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Stripe</div>
          <div class="mt-1 text-2xl font-bold text-indigo-600">{{ stripeCount() }}</div>
        </div>
      </div>

      @if (errorMessage()) {
        <div role="alert" class="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
          {{ errorMessage() }}
        </div>
      }

      @if (validationMessage()) {
        <div class="rounded-xl bg-sky-50 border border-sky-200 p-3.5 text-sm text-sky-800">
          {{ validationMessage() }}
        </div>
      }

      @if (showForm()) {
        <form (ngSubmit)="savePayment()" class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
          <h2 class="text-lg font-semibold text-slate-800">
            {{ editingId() ? 'Edit Payment Method' : 'Add Payment Method' }}
          </h2>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">User</label>
              <select
                name="userId"
                required
                [(ngModel)]="form.userId"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="">Select a user...</option>
                @for (u of users(); track u.id) {
                  <option [value]="u.id">{{ u.fullName }} ({{ u.email }})</option>
                }
              </select>
            </div>

            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">Provider</label>
              <select
                name="provider"
                [(ngModel)]="form.provider"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="PAYPAL">PAYPAL</option>
                <option value="STRIPE">STRIPE</option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Account Identifier (PayPal: email/PAYID- • Stripe: pm_...)
              </label>
              <input
                name="accountIdentifier"
                required
                [(ngModel)]="form.accountIdentifier"
                placeholder="buyer@paypal.com or pm_card_visa"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">Label</label>
              <input
                name="label"
                [(ngModel)]="form.label"
                placeholder="PayPal Sandbox"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">Status</label>
              <select
                name="status"
                [(ngModel)]="form.status"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
                <option value="REVOKED">REVOKED</option>
              </select>
            </div>
          </div>

          <label class="inline-flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="default" [(ngModel)]="form.default" class="rounded" />
            Default payment method
          </label>

          <div class="flex flex-wrap gap-2">
            <button
              type="submit"
              class="rounded-xl bg-sky-600 text-white px-4 py-2 text-sm font-medium hover:bg-sky-700 cursor-pointer"
            >
              Save
            </button>
            <button
              type="button"
              (click)="validateSandbox()"
              class="rounded-xl border border-sky-300 px-4 py-2 text-sm text-sky-700 hover:bg-sky-50 cursor-pointer"
            >
              Validate Sandbox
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
              <th class="px-5 py-3.5 font-semibold">User</th>
              <th class="px-5 py-3.5 font-semibold">Provider</th>
              <th class="px-5 py-3.5 font-semibold">Identifier</th>
              <th class="px-5 py-3.5 font-semibold">Label</th>
              <th class="px-5 py-3.5 font-semibold">Status</th>
              <th class="px-5 py-3.5 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (pm of payments(); track pm.id) {
              <tr class="hover:bg-sky-50/40 transition">
                <td class="px-5 py-3.5 text-slate-700">{{ getUserEmail(pm.userId) }}</td>
                <td class="px-5 py-3.5">
                  <span
                    [class]="pm.provider === 'PAYPAL' ? 'bg-sky-50 text-sky-700 border-sky-200' : 'bg-indigo-50 text-indigo-700 border-indigo-200'"
                    class="rounded-full border px-2.5 py-0.5 text-xs font-medium"
                  >
                    {{ pm.provider }}
                  </span>
                </td>
                <td class="px-5 py-3.5 text-slate-600">{{ pm.accountIdentifier }}</td>
                <td class="px-5 py-3.5 text-slate-600">{{ pm.label || '—' }}</td>
                <td class="px-5 py-3.5">
                  <span
                    [class]="pm.status === 'ACTIVE' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'"
                    class="rounded-full border px-2.5 py-0.5 text-xs font-medium"
                  >
                    {{ pm.status }}
                  </span>
                </td>
                <td class="px-5 py-3.5 text-right space-x-3">
                  <button
                    type="button"
                    (click)="openEdit(pm)"
                    class="text-sky-600 hover:text-sky-800 text-xs font-semibold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    (click)="deletePayment(pm.id!)"
                    class="text-red-600 hover:text-red-800 text-xs font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="px-5 py-10 text-center text-slate-400">No payment methods found.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class PaymentsComponent implements OnInit {
  payments = signal<PaymentMethod[]>([]);
  users = signal<User[]>([]);
  errorMessage = signal('');
  validationMessage = signal('');
  showForm = signal(false);
  editingId = signal<string | null>(null);
  form: PaymentMethod = this.emptyForm();

  paypalCount = computed(() => this.payments().filter((p) => p.provider === 'PAYPAL').length);
  stripeCount = computed(() => this.payments().filter((p) => p.provider === 'STRIPE').length);

  constructor(
    private paymentService: PaymentService,
    private userService: UserService
  ) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.userService.getAll().subscribe({
      next: (data) => this.users.set(data),
      error: (err) => this.errorMessage.set(formatApiError(err)),
    });
    this.paymentService.getAll().subscribe({
      next: (data) => this.payments.set(data),
      error: (err) => this.errorMessage.set(formatApiError(err)),
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form = this.emptyForm();
    this.errorMessage.set('');
    this.validationMessage.set('');
    this.showForm.set(true);
  }

  openEdit(pm: PaymentMethod): void {
    this.editingId.set(pm.id ?? null);
    this.form = { ...pm };
    this.errorMessage.set('');
    this.validationMessage.set('');
    this.showForm.set(true);
  }

  validateSandbox(): void {
    this.errorMessage.set('');
    this.validationMessage.set('');
    this.paymentService.validate(this.form.provider, this.form.accountIdentifier).subscribe({
      next: (res) => this.validationMessage.set(`${res.mode}: ${res.message} (valid=${res.valid})`),
      error: (err) => this.errorMessage.set(formatApiError(err)),
    });
  }

  savePayment(): void {
    this.errorMessage.set('');
    const currentId = this.editingId();
    const req$ = currentId
      ? this.paymentService.update(currentId, this.form)
      : this.paymentService.create(this.form);

    req$.subscribe({
      next: () => {
        this.showForm.set(false);
        this.loadData();
      },
      error: (err) => this.errorMessage.set(formatApiError(err)),
    });
  }

  deletePayment(id: string): void {
    this.errorMessage.set('');
    this.paymentService.delete(id).subscribe({
      next: () => this.loadData(),
      error: (err) => this.errorMessage.set(formatApiError(err)),
    });
  }

  getUserEmail(userId: string): string {
    return this.users().find((u) => u.id === userId)?.email ?? userId;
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
