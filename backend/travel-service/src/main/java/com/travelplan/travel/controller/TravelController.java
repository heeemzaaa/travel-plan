package com.travelplan.travel.controller;

import com.travelplan.travel.model.Travel;
import com.travelplan.travel.service.TravelService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/travels")
public class TravelController {

    private final TravelService travelService;

    public TravelController(TravelService travelService) {
        this.travelService = travelService;
    }

    @GetMapping
    public List<Travel> findAll() {
        return travelService.findAll();
    }

    @GetMapping("/{id}")
    public Travel findById(@PathVariable String id) {
        return travelService.findById(id);
    }

    @PostMapping
    public ResponseEntity<Travel> create(@Valid @RequestBody Travel travel) {
        Travel saved = travelService.create(travel);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(saved.getId())
                .toUri();
        return ResponseEntity.created(location).body(saved);
    }

    @PutMapping("/{id}")
    public Travel update(@PathVariable String id, @Valid @RequestBody Travel travel) {
        return travelService.update(id, travel);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable String id) {
        travelService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
