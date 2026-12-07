package com.travelplan.travel.model;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import org.springframework.data.neo4j.core.schema.GeneratedValue;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;
import org.springframework.data.neo4j.core.schema.Relationship;
import org.springframework.data.neo4j.core.support.UUIDStringGenerator;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Node("Travel")
public class Travel {

    @Id
    @GeneratedValue(UUIDStringGenerator.class)
    private String id;

    @NotBlank(message = "Title is required")
    private String title;

    private String userId;

    @NotNull(message = "Start date is required")
    private LocalDate startDate;

    @NotNull(message = "End date is required")
    private LocalDate endDate;

    @Min(value = 1, message = "Duration must be at least 1 day")
    private int durationDays;

    @NotEmpty(message = "At least one destination is required")
    @Valid
    @Relationship(type = "VISITS", direction = Relationship.Direction.OUTGOING)
    private List<Destination> destinations = new ArrayList<>();

    @Valid
    @Relationship(type = "INCLUDES_ACTIVITY", direction = Relationship.Direction.OUTGOING)
    private List<Activity> activities = new ArrayList<>();

    @NotNull(message = "Accommodation is required")
    @Valid
    @Relationship(type = "STAYS_AT", direction = Relationship.Direction.OUTGOING)
    private Accommodation accommodation;

    @NotNull(message = "Transportation is required")
    @Valid
    @Relationship(type = "USES_TRANSPORT", direction = Relationship.Direction.OUTGOING)
    private Transportation transportation;

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }

    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

    public LocalDate getEndDate() { return endDate; }
    public void setEndDate(LocalDate endDate) { this.endDate = endDate; }

    public int getDurationDays() { return durationDays; }
    public void setDurationDays(int durationDays) { this.durationDays = durationDays; }

    public List<Destination> getDestinations() { return destinations; }
    public void setDestinations(List<Destination> destinations) { this.destinations = destinations; }

    public List<Activity> getActivities() { return activities; }
    public void setActivities(List<Activity> activities) { this.activities = activities; }

    public Accommodation getAccommodation() { return accommodation; }
    public void setAccommodation(Accommodation accommodation) { this.accommodation = accommodation; }

    public Transportation getTransportation() { return transportation; }
    public void setTransportation(Transportation transportation) { this.transportation = transportation; }
}
