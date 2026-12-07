package com.travelplan.travel;

import com.travelplan.travel.repository.TravelRepository;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest
@ActiveProfiles("test")
class TravelServiceApplicationTests {

    @MockitoBean
    private TravelRepository travelRepository;

    @Test
    void contextLoads() {
        // Verifies travel-service application context starts cleanly
    }
}
