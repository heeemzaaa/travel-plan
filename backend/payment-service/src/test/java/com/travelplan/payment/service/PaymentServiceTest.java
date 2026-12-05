package com.travelplan.payment.service;

import com.travelplan.payment.dto.PaymentMethodRequest;
import com.travelplan.payment.dto.PaymentValidationResponse;
import com.travelplan.payment.exception.BadRequestException;
import com.travelplan.payment.exception.ResourceNotFoundException;
import com.travelplan.payment.model.PaymentMethod;
import com.travelplan.payment.model.PaymentProvider;
import com.travelplan.payment.repository.PaymentMethodRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    private PaymentMethodRepository paymentMethodRepository;

    private PaymentService paymentService;

    @BeforeEach
    void setUp() {
        paymentService = new PaymentService(
                paymentMethodRepository,
                "sk_test_12345",
                "paypal_client_123",
                "paypal_secret_123");
    }

    @Test
    void validateSandbox_stripeValid_returnsTrue() {
        PaymentValidationResponse res = paymentService.validateSandbox(PaymentProvider.STRIPE, "pm_card_visa");
        assertTrue(res.isValid());
        assertEquals("SANDBOX", res.getMode());
    }

    @Test
    void validateSandbox_stripeInvalid_returnsFalse() {
        PaymentValidationResponse res = paymentService.validateSandbox(PaymentProvider.STRIPE, "invalid_card");
        assertFalse(res.isValid());
    }

    @Test
    void validateSandbox_paypalValid_returnsTrue() {
        PaymentValidationResponse res = paymentService.validateSandbox(PaymentProvider.PAYPAL, "buyer@sandbox.paypal.com");
        assertTrue(res.isValid());
    }

    @Test
    void create_invalidStripeIdentifier_throwsBadRequest() {
        PaymentMethodRequest req = new PaymentMethodRequest();
        req.setUserId(UUID.randomUUID());
        req.setProvider(PaymentProvider.STRIPE);
        req.setAccountIdentifier("bad_id");

        assertThrows(BadRequestException.class, () -> paymentService.create(req));
    }

    @Test
    void create_validStripeMethod_savesMethod() {
        PaymentMethodRequest req = new PaymentMethodRequest();
        req.setUserId(UUID.randomUUID());
        req.setProvider(PaymentProvider.STRIPE);
        req.setAccountIdentifier("pm_card_visa");
        req.setLabel("Visa 4242");

        when(paymentMethodRepository.save(any(PaymentMethod.class))).thenAnswer(inv -> {
            PaymentMethod pm = inv.getArgument(0);
            pm.setId(UUID.randomUUID());
            return pm;
        });

        PaymentMethod saved = paymentService.create(req);
        assertEquals(PaymentProvider.STRIPE, saved.getProvider());
        assertEquals("pm_card_visa", saved.getAccountIdentifier());
    }

    @Test
    void findById_missing_throwsNotFound() {
        UUID id = UUID.randomUUID();
        when(paymentMethodRepository.findById(id)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> paymentService.findById(id));
    }

    @Test
    void delete_existing_deletesById() {
        UUID id = UUID.randomUUID();
        when(paymentMethodRepository.existsById(id)).thenReturn(true);

        paymentService.delete(id);

        verify(paymentMethodRepository).deleteById(id);
    }
}
