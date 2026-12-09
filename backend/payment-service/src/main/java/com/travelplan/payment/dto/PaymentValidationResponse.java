package com.travelplan.payment.dto;

import com.travelplan.payment.model.PaymentProvider;

public record PaymentValidationResponse(boolean valid, PaymentProvider provider, String mode, String message) {
}
