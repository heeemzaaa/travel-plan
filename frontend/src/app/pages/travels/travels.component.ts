import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TravelService } from '../../services/travel.service';
import { Travel } from '../../models/types';
import { formatApiError } from '../../utils/error.helper';

@Component({
  selector: 'app-travels',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="max-w-6xl mx-auto space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-slate-900 tracking-tight">Travels Management</h1>
          <p class="text-sm text-slate-500">
            Itineraries with destinations, dates, duration, activities, accommodation & transport
          </p>
        </div>
        <button
          type="button"
          (click)="openCreate()"
          class="rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 text-white px-4 py-2.5 text-sm font-semibold shadow-sm hover:from-sky-500 hover:to-indigo-500 transition cursor-pointer"
        >
          + Add Travel
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Total Itineraries</div>
          <div class="mt-1 text-2xl font-bold text-slate-900">{{ travels().length }}</div>
        </div>
        <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
          <div class="text-xs font-semibold uppercase tracking-wider text-slate-400">Destinations Covered</div>
          <div class="mt-1 text-2xl font-bold text-sky-600">{{ totalDestinations() }}</div>
        </div>
      </div>

      @if (errorMessage()) {
        <div role="alert" class="rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-700">
          {{ errorMessage() }}
        </div>
      }

      @if (showForm()) {
        <form (ngSubmit)="saveTravel()" class="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-5">
          <h2 class="text-lg font-semibold text-slate-800">
            {{ editingId() ? 'Edit Travel' : 'Create Travel' }}
          </h2>

          <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div class="md:col-span-2">
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">Title</label>
              <input
                name="title"
                required
                [(ngModel)]="form.title"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">Start Date</label>
              <input
                name="startDate"
                type="date"
                required
                [(ngModel)]="form.startDate"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">End Date</label>
              <input
                name="endDate"
                type="date"
                required
                [(ngModel)]="form.endDate"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">Duration (Days)</label>
              <input
                name="durationDays"
                type="number"
                min="1"
                required
                [(ngModel)]="form.durationDays"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div class="border-t border-slate-200 pt-4">
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-sm font-semibold text-slate-800">Destinations</h3>
              <button type="button" (click)="addDestination()" class="text-xs font-semibold text-sky-600 hover:underline cursor-pointer">
                + Add Destination
              </button>
            </div>
            <div class="space-y-2">
              @for (dest of form.destinations; track $index) {
                <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input
                    [name]="'destCity' + $index"
                    placeholder="City"
                    required
                    [(ngModel)]="dest.city"
                    class="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
                  />
                  <input
                    [name]="'destCountry' + $index"
                    placeholder="Country"
                    required
                    [(ngModel)]="dest.country"
                    class="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
                  />
                  <input
                    [name]="'destDesc' + $index"
                    placeholder="Description"
                    [(ngModel)]="dest.description"
                    class="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
                  />
                </div>
              }
            </div>
          </div>

          <div class="border-t border-slate-200 pt-4">
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-sm font-semibold text-slate-800">Activities</h3>
              <button type="button" (click)="addActivity()" class="text-xs font-semibold text-sky-600 hover:underline cursor-pointer">
                + Add Activity
              </button>
            </div>
            <div class="space-y-2">
              @for (act of form.activities; track $index) {
                <div class="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input
                    [name]="'actName' + $index"
                    placeholder="Activity Name"
                    required
                    [(ngModel)]="act.name"
                    class="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
                  />
                  <input
                    [name]="'actCat' + $index"
                    placeholder="Category"
                    [(ngModel)]="act.category"
                    class="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
                  />
                  <input
                    [name]="'actCost' + $index"
                    type="number"
                    placeholder="Cost"
                    [(ngModel)]="act.cost"
                    class="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
                  />
                </div>
              }
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-200 pt-4">
            <div class="space-y-2">
              <h3 class="text-sm font-semibold text-slate-800">Accommodation</h3>
              <input
                name="accName"
                placeholder="Hotel / Riad Name"
                required
                [(ngModel)]="form.accommodation.name"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
              />
              <input
                name="accType"
                placeholder="Type (HOTEL, RIAD, HOSTEL)"
                [(ngModel)]="form.accommodation.type"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
              />
              <input
                name="accAddress"
                placeholder="Address"
                [(ngModel)]="form.accommodation.address"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
              />
            </div>

            <div class="space-y-2">
              <h3 class="text-sm font-semibold text-slate-800">Transportation</h3>
              <input
                name="trMode"
                placeholder="Mode (FLIGHT, TRAIN, BUS)"
                required
                [(ngModel)]="form.transportation.mode"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
              />
              <input
                name="trCarrier"
                placeholder="Carrier"
                [(ngModel)]="form.transportation.carrier"
                class="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
              />
              <div class="grid grid-cols-2 gap-2">
                <input
                  name="trDep"
                  placeholder="From"
                  [(ngModel)]="form.transportation.departureLocation"
                  class="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
                />
                <input
                  name="trArr"
                  placeholder="To"
                  [(ngModel)]="form.transportation.arrivalLocation"
                  class="rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          </div>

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
              <th class="px-5 py-3.5 font-semibold">Title</th>
              <th class="px-5 py-3.5 font-semibold">Destinations</th>
              <th class="px-5 py-3.5 font-semibold">Dates & Duration</th>
              <th class="px-5 py-3.5 font-semibold">Accommodation</th>
              <th class="px-5 py-3.5 font-semibold">Transport</th>
              <th class="px-5 py-3.5 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (travel of travels(); track travel.id) {
              <tr class="hover:bg-sky-50/40 transition">
                <td class="px-5 py-3.5 font-medium text-slate-900">{{ travel.title }}</td>
                <td class="px-5 py-3.5 text-slate-600">{{ formatDestinations(travel) }}</td>
                <td class="px-5 py-3.5 text-slate-600">
                  {{ travel.startDate }} → {{ travel.endDate }}
                  <span class="ml-1 rounded-full bg-sky-50 border border-sky-200 px-2 py-0.5 text-xs font-medium text-sky-700">
                    {{ travel.durationDays }}d
                  </span>
                </td>
                <td class="px-5 py-3.5 text-slate-600">{{ travel.accommodation.name }}</td>
                <td class="px-5 py-3.5">
                  <span class="rounded-full bg-indigo-50 border border-indigo-200 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
                    {{ travel.transportation.mode }}
                  </span>
                </td>
                <td class="px-5 py-3.5 text-right space-x-3">
                  <button
                    type="button"
                    (click)="openEdit(travel)"
                    class="text-sky-600 hover:text-sky-800 text-xs font-semibold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    (click)="deleteTravel(travel.id!)"
                    class="text-red-600 hover:text-red-800 text-xs font-semibold cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="px-5 py-10 text-center text-slate-400">No travels found.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TravelsComponent implements OnInit {
  travels = signal<Travel[]>([]);
  errorMessage = signal('');
  showForm = signal(false);
  editingId = signal<string | null>(null);
  form: Travel = this.emptyForm();

  totalDestinations = computed(() =>
    this.travels().reduce((sum, t) => sum + t.destinations.length, 0)
  );

  constructor(private travelService: TravelService) {}

  ngOnInit(): void {
    this.loadTravels();
  }

  loadTravels(): void {
    this.travelService.getAll().subscribe({
      next: (data) => this.travels.set(data),
      error: (err) => this.errorMessage.set(formatApiError(err)),
    });
  }

  openCreate(): void {
    this.editingId.set(null);
    this.form = this.emptyForm();
    this.errorMessage.set('');
    this.showForm.set(true);
  }

  openEdit(travel: Travel): void {
    this.editingId.set(travel.id ?? null);
    this.form = JSON.parse(JSON.stringify(travel)) as Travel;
    this.errorMessage.set('');
    this.showForm.set(true);
  }

  addDestination(): void {
    this.form.destinations.push({ city: '', country: '', description: '' });
  }

  addActivity(): void {
    this.form.activities.push({ name: '', category: '', cost: 0 });
  }

  saveTravel(): void {
    this.errorMessage.set('');
    const currentId = this.editingId();
    const req$ = currentId
      ? this.travelService.update(currentId, this.form)
      : this.travelService.create(this.form);

    req$.subscribe({
      next: () => {
        this.showForm.set(false);
        this.loadTravels();
      },
      error: (err) => this.errorMessage.set(formatApiError(err)),
    });
  }

  deleteTravel(id: string): void {
    this.errorMessage.set('');
    this.travelService.delete(id).subscribe({
      next: () => this.loadTravels(),
      error: (err) => this.errorMessage.set(formatApiError(err)),
    });
  }

  formatDestinations(travel: Travel): string {
    return travel.destinations.map((d) => `${d.city}, ${d.country}`).join(' • ');
  }

  private emptyForm(): Travel {
    return {
      title: '',
      startDate: '2026-06-01',
      endDate: '2026-06-07',
      durationDays: 6,
      destinations: [{ city: '', country: '', description: '' }],
      activities: [{ name: '', category: 'SIGHTSEEING', cost: 0 }],
      accommodation: { name: '', type: 'HOTEL', address: '' },
      transportation: { mode: 'FLIGHT', carrier: '', departureLocation: '', arrivalLocation: '' },
    };
  }
}
