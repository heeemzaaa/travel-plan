package com.travelplan.travel.service;

import com.travelplan.travel.exception.BadRequestException;
import com.travelplan.travel.exception.ResourceNotFoundException;
import com.travelplan.travel.model.Accommodation;
import com.travelplan.travel.model.Activity;
import com.travelplan.travel.model.Destination;
import com.travelplan.travel.model.Transportation;
import com.travelplan.travel.model.Travel;
import com.travelplan.travel.repository.TravelRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TravelServiceTest {

    @Mock
    private TravelRepository travelRepository;

    private TravelService travelService;

    @BeforeEach
    void setUp() {
        travelService = new TravelService(travelRepository);
    }

    @Test
    void create_validTravel_savesAndReturnsTravel() {
        Travel travel = buildSampleTravel();
        when(travelRepository.save(any(Travel.class))).thenAnswer(inv -> {
            Travel t = inv.getArgument(0);
            t.setId("travel-1");
            return t;
        });

        Travel saved = travelService.create(travel);
        assertEquals("travel-1", saved.getId());
        assertEquals("Morocco Tour", saved.getTitle());
    }

    @Test
    void create_endDateBeforeStartDate_throwsBadRequest() {
        Travel travel = buildSampleTravel();
        travel.setStartDate(LocalDate.of(2026, 6, 10));
        travel.setEndDate(LocalDate.of(2026, 6, 5));

        assertThrows(BadRequestException.class, () -> travelService.create(travel));
    }

    @Test
    void findById_missing_throwsNotFound() {
        when(travelRepository.findById("missing-id")).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> travelService.findById("missing-id"));
    }

    @Test
    void delete_existing_callsDetachDeleteCascade() {
        when(travelRepository.existsById("travel-1")).thenReturn(true);

        travelService.delete("travel-1");

        verify(travelRepository).detachDeleteCascade("travel-1");
    }

    @Test
    void delete_missing_throwsNotFound() {
        when(travelRepository.existsById("missing-id")).thenReturn(false);
        assertThrows(ResourceNotFoundException.class, () -> travelService.delete("missing-id"));
    }

    private Travel buildSampleTravel() {
        Destination dest = new Destination();
        dest.setCity("Marrakech");
        dest.setCountry("Morocco");

        Activity activity = new Activity();
        activity.setName("Medina Walk");
        activity.setCategory("SIGHTSEEING");
        activity.setScheduledDate(LocalDate.of(2026, 6, 2));
        activity.setCost(40.0);

        Accommodation acc = new Accommodation();
        acc.setName("Riad Atlas");
        acc.setType("RIAD");

        Transportation tr = new Transportation();
        tr.setMode("FLIGHT");
        tr.setCarrier("Royal Air Maroc");

        Travel travel = new Travel();
        travel.setTitle("Morocco Tour");
        travel.setStartDate(LocalDate.of(2026, 6, 1));
        travel.setEndDate(LocalDate.of(2026, 6, 7));
        travel.setDurationDays(6);
        travel.setDestinations(List.of(dest));
        travel.setActivities(List.of(activity));
        travel.setAccommodation(acc);
        travel.setTransportation(tr);
        return travel;
    }
}
