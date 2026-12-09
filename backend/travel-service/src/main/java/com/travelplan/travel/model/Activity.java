package com.travelplan.travel.model;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.neo4j.core.schema.GeneratedValue;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;
import org.springframework.data.neo4j.core.support.UUIDStringGenerator;

import java.time.LocalDate;

@Node("Activity")
@Getter
@Setter
public class Activity {

    @Id
    @GeneratedValue(UUIDStringGenerator.class)
    private String id;

    @NotBlank(message = "Activity name is required")
    private String name;

    private String category;
    private LocalDate scheduledDate;
    private double cost;
}
