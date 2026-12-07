package com.travelplan.travel.service;

import com.travelplan.travel.exception.BadRequestException;
import com.travelplan.travel.exception.ResourceNotFoundException;
import com.travelplan.travel.model.Travel;
import com.travelplan.travel.repository.TravelRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class TravelService {

    private static final Logger log = LoggerFactory.getLogger(TravelService.class);

    private final TravelRepository travelRepository;

    public TravelService(TravelRepository travelRepository) {
        this.travelRepository = travelRepository;
    }

    public List<Travel> findAll() {
        return travelRepository.findAll();
    }

    public Travel findById(String id) {
        Optional<Travel> found = travelRepository.findById(id);
        if (found.isEmpty()) {
            throw new ResourceNotFoundException("Travel not found: " + id);
        }
        return found.get();
    }

    public Travel create(Travel travel) {
        validateDates(travel);
        travel.setId(null);
        Travel saved = travelRepository.save(travel);
        log.info("Created travel id={}, title={}", saved.getId(), saved.getTitle());
        return saved;
    }

    public Travel update(String id, Travel updated) {
        validateDates(updated);
        if (!travelRepository.existsById(id)) {
            throw new ResourceNotFoundException("Travel not found: " + id);
        }
        updated.setId(id);
        Travel saved = travelRepository.save(updated);
        log.info("Updated travel id={}", saved.getId());
        return saved;
    }

    public void delete(String id) {
        if (!travelRepository.existsById(id)) {
            throw new ResourceNotFoundException("Travel not found: " + id);
        }
        travelRepository.detachDeleteCascade(id);
        log.info("Deleted travel id={} with DETACH DELETE cascade", id);
    }

    private void validateDates(Travel travel) {
        if (travel.getEndDate().isBefore(travel.getStartDate())) {
            throw new BadRequestException("End date must be on or after start date");
        }
    }
}
