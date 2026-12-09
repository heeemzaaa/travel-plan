package com.travelplan.payment.model;

import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PaymentMethodTest {

    @Test
    void gettersAndSettersExposePaymentMethodFields() {
        PaymentMethod method = new PaymentMethod();
        UUID id = UUID.randomUUID();
        UUID userId = UUID.randomUUID();

        method.setId(id);
        method.setUserId(userId);
        method.setProvider(PaymentProvider.STRIPE);
        method.setAccountIdentifier("pm_card_visa");
        method.setLabel("Travel card");
        method.setDefault(true);
        method.setStatus(PaymentStatus.INACTIVE);

        assertEquals(id, method.getId());
        assertEquals(userId, method.getUserId());
        assertEquals(PaymentProvider.STRIPE, method.getProvider());
        assertEquals("pm_card_visa", method.getAccountIdentifier());
        assertEquals("Travel card", method.getLabel());
        assertTrue(method.isDefault());
        assertEquals(PaymentStatus.INACTIVE, method.getStatus());

        method.onCreate();
        assertNotNull(method.getCreatedAt());
        assertNotNull(method.getUpdatedAt());
        method.onUpdate();
        assertTrue(method.getUpdatedAt().compareTo(method.getCreatedAt()) >= 0);
    }
}
