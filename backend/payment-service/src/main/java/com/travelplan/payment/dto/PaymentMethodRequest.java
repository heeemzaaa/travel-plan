package com.travelplan.payment.dto;

import com.travelplan.payment.model.PaymentProvider;
import com.travelplan.payment.model.PaymentStatus;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record PaymentMethodRequest(
    @NotNull(message = "User ID is required")
    UUID userId,

    @NotNull(message = "Provider is required")
    PaymentProvider provider,

    @NotBlank(message = "Account identifier is required")
    String accountIdentifier,

    String label,

    @JsonProperty("default")
    boolean isDefault,

    PaymentStatus status
) {
}
