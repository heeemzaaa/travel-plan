package com.travelplan.travel.model;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.data.neo4j.core.schema.GeneratedValue;
import org.springframework.data.neo4j.core.schema.Id;
import org.springframework.data.neo4j.core.schema.Node;
import org.springframework.data.neo4j.core.support.UUIDStringGenerator;

import java.time.LocalDate;

@Node("Accommodation")
@Getter
@Setter
public class Accommodation {

    @Id
    @GeneratedValue(UUIDStringGenerator.class)
    private String id;

    @NotBlank(message = "Accommodation name is required")
    private String name;

    private String type;
    private String address;
    private LocalDate checkIn;
    private LocalDate checkOut;
}
