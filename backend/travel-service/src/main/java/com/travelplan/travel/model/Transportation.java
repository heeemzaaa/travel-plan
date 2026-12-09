package com.travelplan.travel.model;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.neo4j.core.schema.GeneratedValue;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;
import org.springframework.data.neo4j.core.support.UUIDStringGenerator;

@Node("Transportation")
@Getter
@Setter
public class Transportation {

    @Id
    @GeneratedValue(UUIDStringGenerator.class)
    private String id;

    @NotBlank(message = "Transport mode is required")
    private String mode;

    private String carrier;
    private String departureLocation;
    private String arrivalLocation;
    private String departureTime;
    private String arrivalTime;
}
