package com.travelplan.payment.dto;

import com.travelplan.payment.model.PaymentProvider;

public class PaymentValidationResponse {

    private boolean valid;
    private PaymentProvider provider;
    private String mode;
    private String message;

    public PaymentValidationResponse(boolean valid, PaymentProvider provider, String mode, String message) {
        this.valid = valid;
        this.provider = provider;
        this.mode = mode;
        this.message = message;
    }

    public boolean isValid() { return valid; }
    public PaymentProvider getProvider() { return provider; }
    public String getMode() { return mode; }
    public String getMessage() { return message; }
}
