package com.travelplan.travel.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelplan.travel.model.Accommodation;
import com.travelplan.travel.model.Activity;
import com.travelplan.travel.model.Destination;
import com.travelplan.travel.model.Transportation;
import com.travelplan.travel.model.Travel;
import com.travelplan.travel.repository.TravelRepository;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Date;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class TravelControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private TravelRepository travelRepository;

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    @Test
    void getTravels_unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/travels"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void getTravels_nonAdmin_returns403() throws Exception {
        String token = createToken("user@travelplan.local", "ROLE_USER");
        mockMvc.perform(get("/api/travels")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void createTravel_asAdmin_returns201() throws Exception {
        String token = createToken("admin@travelplan.local", "ROLE_ADMIN");
        Travel sample = buildSampleTravel();
        when(travelRepository.save(any(Travel.class))).thenAnswer(inv -> {
            Travel t = inv.getArgument(0);
            t.setId("travel-123");
            return t;
        });

        mockMvc.perform(post("/api/travels")
                        .header("Authorization", "Bearer " + token)
                        .header("X-Trace-Id", "trace-abc-123")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(sample)))
                .andExpect(status().isCreated())
                .andExpect(header().string("X-Trace-Id", "trace-abc-123"))
                .andExpect(jsonPath("$.id").value("travel-123"))
                .andExpect(jsonPath("$.title").value("Morocco Tour"));
    }

    @Test
    void createTravel_missingFields_returns400() throws Exception {
        String token = createToken("admin@travelplan.local", "ROLE_ADMIN");
        Travel empty = new Travel();

        mockMvc.perform(post("/api/travels")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(empty)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.title").exists());
    }

    @Test
    void getTravelById_missing_returns404() throws Exception {
        String token = createToken("admin@travelplan.local", "ROLE_ADMIN");
        when(travelRepository.findById("unknown")).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/travels/unknown")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void deleteTravel_asAdmin_returns204() throws Exception {
        String token = createToken("admin@travelplan.local", "ROLE_ADMIN");
        when(travelRepository.existsById("travel-123")).thenReturn(true);

        mockMvc.perform(delete("/api/travels/travel-123")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
    }

    private String createToken(String email, String role) {
        SecretKey key = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(email)
                .claim("role", role)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(3600)))
                .signWith(key)
                .compact();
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
