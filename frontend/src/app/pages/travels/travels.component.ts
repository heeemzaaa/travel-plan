import { Component, OnInit } from '@angular/core';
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
          <h1 class="text-2xl font-bold text-slate-900">Travels Management</h1>
          <p class="text-sm text-slate-500">
            Manage itineraries (destinations, dates, duration, activities, accommodation, transportation)
          </p>
        </div>
        <button
          type="button"
          (click)="openCreate()"
          class="rounded-lg bg-blue-600 text-white px-4 py-2 text-sm font-medium hover:bg-blue-700 cursor-pointer"
        >
          + Add Travel
        </button>
      </div>

      @if (errorMessage) {
        <div role="alert" class="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          {{ errorMessage }}
        </div>
      }

      @if (showForm) {
        <form (ngSubmit)="saveTravel()" class="bg-white rounded-xl shadow-sm p-6 space-y-5">
          <h2 class="text-lg font-semibold text-slate-800">
            {{ editingId ? 'Edit Travel' : 'Create Travel' }}
          </h2>

          <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div class="md:col-span-2">
              <label class="block text-sm font-medium text-slate-700 mb-1">Title</label>
              <input
                name="title"
                required
                [(ngModel)]="form.title"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Start Date</label>
              <input
                name="startDate"
                type="date"
                required
                [(ngModel)]="form.startDate"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">End Date</label>
              <input
                name="endDate"
                type="date"
                required
                [(ngModel)]="form.endDate"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-slate-700 mb-1">Duration (Days)</label>
              <input
                name="durationDays"
                type="number"
                min="1"
                required
                [(ngModel)]="form.durationDays"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div class="border-t border-slate-200 pt-4">
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-sm font-semibold text-slate-800">Destinations</h3>
              <button type="button" (click)="addDestination()" class="text-xs text-blue-600 hover:underline cursor-pointer">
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
                    class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    [name]="'destCountry' + $index"
                    placeholder="Country"
                    required
                    [(ngModel)]="dest.country"
                    class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    [name]="'destDesc' + $index"
                    placeholder="Description"
                    [(ngModel)]="dest.description"
                    class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
              }
            </div>
          </div>

          <div class="border-t border-slate-200 pt-4">
            <div class="flex items-center justify-between mb-2">
              <h3 class="text-sm font-semibold text-slate-800">Activities</h3>
              <button type="button" (click)="addActivity()" class="text-xs text-blue-600 hover:underline cursor-pointer">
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
                    class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    [name]="'actCat' + $index"
                    placeholder="Category"
                    [(ngModel)]="act.category"
                    class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <input
                    [name]="'actCost' + $index"
                    type="number"
                    placeholder="Cost"
                    [(ngModel)]="act.cost"
                    class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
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
                class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <input
                name="accType"
                placeholder="Type (HOTEL, RIAD, HOSTEL)"
                [(ngModel)]="form.accommodation.type"
                class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <input
                name="accAddress"
                placeholder="Address"
                [(ngModel)]="form.accommodation.address"
                class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div class="space-y-2">
              <h3 class="text-sm font-semibold text-slate-800">Transportation</h3>
              <input
                name="trMode"
                placeholder="Mode (FLIGHT, TRAIN, BUS)"
                required
                [(ngModel)]="form.transportation.mode"
                class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <input
                name="trCarrier"
                placeholder="Carrier"
                [(ngModel)]="form.transportation.carrier"
                class="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <div class="grid grid-cols-2 gap-2">
                <input
                  name="trDep"
                  placeholder="From"
                  [(ngModel)]="form.transportation.departureLocation"
                  class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
                <input
                  name="trArr"
                  placeholder="To"
                  [(ngModel)]="form.transportation.arrivalLocation"
                  class="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
            </div>
          </div>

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
              <th class="px-4 py-3 font-medium">Title</th>
              <th class="px-4 py-3 font-medium">Destinations</th>
              <th class="px-4 py-3 font-medium">Dates & Duration</th>
              <th class="px-4 py-3 font-medium">Accommodation</th>
              <th class="px-4 py-3 font-medium">Transport</th>
              <th class="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            @for (travel of travels; track travel.id) {
              <tr class="hover:bg-slate-50">
                <td class="px-4 py-3 font-medium text-slate-900">{{ travel.title }}</td>
                <td class="px-4 py-3 text-slate-600">
                  {{ formatDestinations(travel) }}
                </td>
                <td class="px-4 py-3 text-slate-600">
                  {{ travel.startDate }} → {{ travel.endDate }} ({{ travel.durationDays }}d)
                </td>
                <td class="px-4 py-3 text-slate-600">{{ travel.accommodation.name }}</td>
                <td class="px-4 py-3 text-slate-600">{{ travel.transportation.mode }}</td>
                <td class="px-4 py-3 text-right space-x-2">
                  <button
                    type="button"
                    (click)="openEdit(travel)"
                    class="text-blue-600 hover:underline text-xs font-medium cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    (click)="deleteTravel(travel.id!)"
                    class="text-red-600 hover:underline text-xs font-medium cursor-pointer"
                  >
                    Delete
                  </button>
                </td>
              </tr>
            } @empty {
              <tr>
                <td colspan="6" class="px-4 py-8 text-center text-slate-500">No travels found.</td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class TravelsComponent implements OnInit {
  travels: Travel[] = [];
  errorMessage = '';
  showForm = false;
  editingId: string | null = null;
  form: Travel = this.emptyForm();

  constructor(private travelService: TravelService) {}

  ngOnInit(): void {
    this.loadTravels();
  }

  loadTravels(): void {
    this.travelService.getAll().subscribe({
      next: (data) => (this.travels = data),
      error: (err) => (this.errorMessage = formatApiError(err)),
    });
  }

  openCreate(): void {
    this.editingId = null;
    this.form = this.emptyForm();
    this.errorMessage = '';
    this.showForm = true;
  }

  openEdit(travel: Travel): void {
    this.editingId = travel.id ?? null;
    this.form = JSON.parse(JSON.stringify(travel)) as Travel;
    this.errorMessage = '';
    this.showForm = true;
  }

  addDestination(): void {
    this.form.destinations.push({ city: '', country: '', description: '' });
  }

  addActivity(): void {
    this.form.activities.push({ name: '', category: '', cost: 0 });
  }

  saveTravel(): void {
    this.errorMessage = '';
    const req$ = this.editingId
      ? this.travelService.update(this.editingId, this.form)
      : this.travelService.create(this.form);

    req$.subscribe({
      next: () => {
        this.showForm = false;
        this.loadTravels();
      },
      error: (err) => (this.errorMessage = formatApiError(err)),
    });
  }

  deleteTravel(id: string): void {
    this.errorMessage = '';
    this.travelService.delete(id).subscribe({
      next: () => this.loadTravels(),
      error: (err) => (this.errorMessage = formatApiError(err)),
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
