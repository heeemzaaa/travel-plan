import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TravelService } from './travel.service';
import { Travel } from '../models/types';

describe('TravelService', () => {
  let service: TravelService;
  let http: HttpTestingController;
  const travel = { title: 'Weekend', destinations: [] } as unknown as Travel;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(TravelService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('gets all travels', () => {
    service.getAll().subscribe();
    const request = http.expectOne('/api/travels');
    expect(request.request.method).toBe('GET');
    request.flush([travel]);
  });

  it('creates, updates, and deletes travels', () => {
    service.create(travel).subscribe();
    const create = http.expectOne('/api/travels');
    expect(create.request.method).toBe('POST');
    expect(create.request.body).toEqual(travel);
    create.flush(travel);

    service.update('t1', travel).subscribe();
    const update = http.expectOne('/api/travels/t1');
    expect(update.request.method).toBe('PUT');
    update.flush(travel);

    service.delete('t1').subscribe();
    const remove = http.expectOne('/api/travels/t1');
    expect(remove.request.method).toBe('DELETE');
    remove.flush(null);
  });
});
