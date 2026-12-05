package com.travelplan.payment.dto;

import com.travelplan.payment.model.PaymentProvider;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public class PaymentValidationRequest {

    @NotNull(message = "Provider is required")
    private PaymentProvider provider;

    @NotBlank(message = "Account identifier is required")
    private String accountIdentifier;

    public PaymentProvider getProvider() { return provider; }
    public void setProvider(PaymentProvider provider) { this.provider = provider; }

    public String getAccountIdentifier() { return accountIdentifier; }
    public void setAccountIdentifier(String accountIdentifier) { this.accountIdentifier = accountIdentifier; }
}
