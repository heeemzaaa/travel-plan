package com.travelplan.payment.dto;

import com.travelplan.payment.model.PaymentProvider;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record PaymentValidationRequest(
    @NotNull(message = "Provider is required")
    PaymentProvider provider,

    @NotBlank(message = "Account identifier is required")
    String accountIdentifier
) {
}
