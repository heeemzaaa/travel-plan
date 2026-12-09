import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError } from 'rxjs';
import { TravelsComponent } from './travels.component';
import { TravelService } from '../../services/travel.service';
import { Travel } from '../../models/types';

describe('TravelsComponent', () => {
  let travelService: {
    getAll: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  const travel: Travel = {
    id: 't1',
    title: 'Morocco Tour',
    startDate: '2026-06-01',
    endDate: '2026-06-07',
    durationDays: 6,
    destinations: [{ city: 'Marrakech', country: 'Morocco', description: 'Old town' }],
    activities: [{ name: 'Medina Walk', category: 'TOUR', cost: 40 }],
    accommodation: { name: 'Riad Atlas', type: 'RIAD', address: 'Medina' },
    transportation: { mode: 'FLIGHT', carrier: 'Airline', departureLocation: 'NYC', arrivalLocation: 'RAK' },
  };

  beforeEach(() => {
    travelService = {
      getAll: vi.fn().mockReturnValue(of([travel])),
      create: vi.fn().mockReturnValue(of(travel)),
      update: vi.fn().mockReturnValue(of(travel)),
      delete: vi.fn().mockReturnValue(of(void 0)),
    };
    TestBed.configureTestingModule({
      imports: [TravelsComponent],
      providers: [{ provide: TravelService, useValue: travelService }],
    });
  });

  function createComponent() {
    const fixture = TestBed.createComponent(TravelsComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('loads and displays travel details and computes destinations', () => {
    const fixture = createComponent();
    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('Morocco Tour');
    expect(text).toContain('Marrakech, Morocco');
    expect(text).toContain('Riad Atlas');
    expect(text).toContain('FLIGHT');
    expect(fixture.componentInstance.totalDestinations()).toBe(1);
    expect(fixture.componentInstance.formatDestinations(travel)).toBe('Marrakech, Morocco');
  });

  it('shows load errors', () => {
    travelService.getAll.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
    const component = createComponent().componentInstance;
    expect(component.errorMessage()).toContain('500');
  });

  it('opens a clean create form and appends destinations and activities', () => {
    const component = createComponent().componentInstance;
    component.errorMessage.set('old');
    component.openCreate();
    component.addDestination();
    component.addActivity();

    expect(component.editingId()).toBeNull();
    expect(component.showForm()).toBe(true);
    expect(component.errorMessage()).toBe('');
    expect(component.form.startDate).toBe('2026-06-01');
    expect(component.form.destinations).toHaveLength(2);
    expect(component.form.activities).toHaveLength(2);
    expect(component.form.activities[1].category).toBe('');
  });

  it('opens edit form with a deep copy so nested edits do not mutate source', () => {
    const component = createComponent().componentInstance;
    component.openEdit(travel);
    component.form.destinations[0].city = 'Changed';

    expect(component.editingId()).toBe('t1');
    expect(component.showForm()).toBe(true);
    expect(travel.destinations[0].city).toBe('Marrakech');
  });

  it('renders the travel form and wires add, edit, and cancel controls', () => {
    const fixture = createComponent();
    const element = fixture.nativeElement as HTMLElement;
    const editButton = Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.trim() === 'Edit'
    );
    editButton?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.editingId()).toBe('t1');
    expect(element.querySelector('input[name="title"]')).not.toBeNull();
    expect(element.querySelector('input[placeholder="Activity Name"]')).not.toBeNull();
    expect(element.querySelector('input[name="accName"]')).not.toBeNull();
    expect(element.querySelector('input[name="trMode"]')).not.toBeNull();

    const buttons = Array.from(element.querySelectorAll('button'));
    buttons.find((button) => button.textContent?.includes('Add Destination'))?.click();
    buttons.find((button) => button.textContent?.includes('Add Activity'))?.click();
    fixture.detectChanges();
    expect(element.querySelectorAll('input[placeholder="City"]')).toHaveLength(2);
    expect(element.querySelectorAll('input[placeholder="Activity Name"]')).toHaveLength(2);

    Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Cancel')?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.showForm()).toBe(false);
  });

  it('renders the empty state when no travels exist', () => {
    travelService.getAll.mockReturnValue(of([]));
    const fixture = createComponent();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No travels found.');
    expect(fixture.componentInstance.totalDestinations()).toBe(0);
  });

  it('creates travel then reloads on success', () => {
    const component = createComponent().componentInstance;
    component.openCreate();
    component.form = travel;
    const callsBefore = travelService.getAll.mock.calls.length;

    component.saveTravel();

    expect(travelService.create).toHaveBeenCalledWith(travel);
    expect(component.showForm()).toBe(false);
    expect(travelService.getAll).toHaveBeenCalledTimes(callsBefore + 1);
  });

  it('updates travel and displays service errors', () => {
    const component = createComponent().componentInstance;
    component.openEdit(travel);
    travelService.update.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 409 })));

    component.saveTravel();

    expect(travelService.update).toHaveBeenCalledWith('t1', component.form);
    expect(component.errorMessage()).toContain('409');
  });

  it('deletes travel then reloads on success', () => {
    const component = createComponent().componentInstance;
    const callsBefore = travelService.getAll.mock.calls.length;

    component.deleteTravel('t1');

    expect(travelService.delete).toHaveBeenCalledWith('t1');
    expect(travelService.getAll).toHaveBeenCalledTimes(callsBefore + 1);
  });

  it('displays delete errors', () => {
    travelService.delete.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 404 })));
    const component = createComponent().componentInstance;
    component.deleteTravel('missing');
    expect(component.errorMessage()).toContain('404');
  });
});
