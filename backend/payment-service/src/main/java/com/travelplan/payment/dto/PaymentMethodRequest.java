package com.travelplan.payment.dto;

import com.travelplan.payment.model.PaymentProvider;
import com.travelplan.payment.model.PaymentStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public class PaymentMethodRequest {

    @NotNull(message = "User ID is required")
    private UUID userId;

    @NotNull(message = "Provider is required")
    private PaymentProvider provider;

    @NotBlank(message = "Account identifier is required")
    private String accountIdentifier;

    private String label;
    private boolean isDefault;
    private PaymentStatus status;

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }

    public PaymentProvider getProvider() { return provider; }
    public void setProvider(PaymentProvider provider) { this.provider = provider; }

    public String getAccountIdentifier() { return accountIdentifier; }
    public void setAccountIdentifier(String accountIdentifier) { this.accountIdentifier = accountIdentifier; }

    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }

    public boolean isDefault() { return isDefault; }
    public void setDefault(boolean isDefault) { this.isDefault = isDefault; }

    public PaymentStatus getStatus() { return status; }
    public void setStatus(PaymentStatus status) { this.status = status; }
}
