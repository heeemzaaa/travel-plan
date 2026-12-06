import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { TravelsComponent } from './travels.component';
import { TravelService } from '../../services/travel.service';

describe('TravelsComponent', () => {
  it('loads and displays travel itineraries with destinations, accommodation, and transport', () => {
    const mockTravelService = {
      getAll: () =>
        of([
          {
            id: 't1',
            title: 'Morocco Tour',
            startDate: '2026-06-01',
            endDate: '2026-06-07',
            durationDays: 6,
            destinations: [{ city: 'Marrakech', country: 'Morocco' }],
            activities: [{ name: 'Medina Walk', cost: 40 }],
            accommodation: { name: 'Riad Atlas' },
            transportation: { mode: 'FLIGHT' },
          },
        ]),
    };

    TestBed.configureTestingModule({
      imports: [TravelsComponent],
      providers: [{ provide: TravelService, useValue: mockTravelService }],
    });

    const fixture = TestBed.createComponent(TravelsComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent;
    expect(text).toContain('Morocco Tour');
    expect(text).toContain('Marrakech, Morocco');
    expect(text).toContain('Riad Atlas');
    expect(text).toContain('FLIGHT');
  });
});
