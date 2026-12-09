package com.travelplan.payment.service;

import com.travelplan.payment.dto.PaymentMethodRequest;
import com.travelplan.payment.dto.PaymentValidationResponse;
import com.travelplan.payment.exception.BadRequestException;
import com.travelplan.payment.exception.ResourceNotFoundException;
import com.travelplan.payment.model.PaymentMethod;
import com.travelplan.payment.model.PaymentProvider;
import com.travelplan.payment.model.PaymentStatus;
import com.travelplan.payment.repository.PaymentMethodRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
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
        assertTrue(res.valid());
        assertEquals("SANDBOX", res.mode());
    }

    @Test
    void validateSandbox_stripeInvalid_returnsFalse() {
        PaymentValidationResponse res = paymentService.validateSandbox(PaymentProvider.STRIPE, "invalid_card");
        assertFalse(res.valid());
    }

    @Test
    void validateSandbox_coversStripePrefixesAndMissingInput() {
        assertTrue(paymentService.validateSandbox(PaymentProvider.STRIPE, "tok_1").valid());
        assertTrue(paymentService.validateSandbox(PaymentProvider.STRIPE, "card_1").valid());
        assertFalse(paymentService.validateSandbox(PaymentProvider.STRIPE, "pm_").valid());
        assertFalse(paymentService.validateSandbox(null, "pm_card_visa").valid());
        assertFalse(paymentService.validateSandbox(PaymentProvider.STRIPE, null).valid());
        assertFalse(paymentService.validateSandbox(PaymentProvider.PAYPAL, " ").valid());
    }

    @Test
    void validateSandbox_paypalValid_returnsTrue() {
        PaymentValidationResponse res = paymentService.validateSandbox(PaymentProvider.PAYPAL, "buyer@sandbox.paypal.com");
        assertTrue(res.valid());
    }

    @Test
    void validateSandbox_coversPaypalPayIdInvalidInputAndMissingCredentials() {
        assertTrue(paymentService.validateSandbox(PaymentProvider.PAYPAL, "PAYID-12345").valid());
        assertFalse(paymentService.validateSandbox(PaymentProvider.PAYPAL, "not-an-account").valid());

        PaymentService missingPaypalCredentials = new PaymentService(paymentMethodRepository, "stripe", "", "secret");
        PaymentService missingStripeKey = new PaymentService(paymentMethodRepository, " ", "client", "secret");
        assertFalse(missingPaypalCredentials.validateSandbox(PaymentProvider.PAYPAL, "buyer@example.com").valid());
        assertFalse(missingStripeKey.validateSandbox(PaymentProvider.STRIPE, "pm_card_visa").valid());
    }

    @Test
    void findAllFiltersByUserOnlyWhenUserIdIsProvided() {
        UUID userId = UUID.randomUUID();
        List<PaymentMethod> methods = List.of(new PaymentMethod());
        when(paymentMethodRepository.findByUserId(userId)).thenReturn(methods);
        when(paymentMethodRepository.findAll()).thenReturn(methods);

        assertEquals(methods, paymentService.findAll(userId));
        assertEquals(methods, paymentService.findAll(null));
        verify(paymentMethodRepository).findByUserId(userId);
        verify(paymentMethodRepository).findAll();
    }

    @Test
    void findById_existing_returnsMethod() {
        UUID id = UUID.randomUUID();
        PaymentMethod method = new PaymentMethod();
        when(paymentMethodRepository.findById(id)).thenReturn(Optional.of(method));

        assertEquals(method, paymentService.findById(id));
    }

    @Test
    void create_invalidStripeIdentifier_throwsBadRequest() {
        PaymentMethodRequest req = request(PaymentProvider.STRIPE, "bad_id");

        assertThrows(BadRequestException.class, () -> paymentService.create(req));
    }

    @Test
    void create_validStripeMethod_savesMethod() {
        PaymentMethodRequest req = new PaymentMethodRequest(
            UUID.randomUUID(), PaymentProvider.STRIPE, "pm_card_visa", "Visa 4242", false, null);

        when(paymentMethodRepository.save(any(PaymentMethod.class))).thenAnswer(inv -> {
            PaymentMethod pm = inv.getArgument(0);
            pm.setId(UUID.randomUUID());
            return pm;
        });

        PaymentMethod saved = paymentService.create(req);
        assertEquals(PaymentProvider.STRIPE, saved.getProvider());
        assertEquals("pm_card_visa", saved.getAccountIdentifier());
        assertEquals(PaymentStatus.ACTIVE, saved.getStatus());
    }

    @Test
    void createTrimsIdentifierAndUsesExplicitStatus() {
        PaymentMethodRequest request = new PaymentMethodRequest(
            UUID.randomUUID(), PaymentProvider.PAYPAL, " buyer@example.com ", "Travel account", true,
            PaymentStatus.INACTIVE);
        when(paymentMethodRepository.save(any(PaymentMethod.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PaymentMethod saved = paymentService.create(request);

        assertEquals("buyer@example.com", saved.getAccountIdentifier());
        assertEquals("Travel account", saved.getLabel());
        assertTrue(saved.isDefault());
        assertEquals(PaymentStatus.INACTIVE, saved.getStatus());
    }

    @Test
    void createWithMissingProviderCredentialsDoesNotSave() {
        PaymentService missingCredentials = new PaymentService(paymentMethodRepository, "stripe", null, "secret");
        PaymentMethodRequest request = request(PaymentProvider.PAYPAL, "buyer@example.com");

        assertThrows(BadRequestException.class,
            () -> missingCredentials.create(request));
        verify(paymentMethodRepository, never()).save(any(PaymentMethod.class));
    }

    @Test
    void findById_missing_throwsNotFound() {
        UUID id = UUID.randomUUID();
        when(paymentMethodRepository.findById(id)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> paymentService.findById(id));
    }

    @Test
    void updateUpdatesFieldsAndPreservesStatusWhenOmitted() {
        UUID id = UUID.randomUUID();
        PaymentMethod existing = new PaymentMethod();
        existing.setId(id);
        existing.setStatus(PaymentStatus.INACTIVE);
        when(paymentMethodRepository.findById(id)).thenReturn(Optional.of(existing));
        when(paymentMethodRepository.save(any(PaymentMethod.class))).thenAnswer(invocation -> invocation.getArgument(0));
        PaymentMethodRequest request = new PaymentMethodRequest(
            UUID.randomUUID(), PaymentProvider.STRIPE, " pm_card_visa ", "Updated label", true, null);

        PaymentMethod updated = paymentService.update(id, request);

        assertEquals(id, updated.getId());
        assertEquals(request.userId(), updated.getUserId());
        assertEquals(PaymentProvider.STRIPE, updated.getProvider());
        assertEquals("pm_card_visa", updated.getAccountIdentifier());
        assertEquals("Updated label", updated.getLabel());
        assertTrue(updated.isDefault());
        assertEquals(PaymentStatus.INACTIVE, updated.getStatus());
    }

    @Test
    void updateCanChangeStatusAndRejectsInvalidOrMissingMethods() {
        UUID id = UUID.randomUUID();
        PaymentMethod existing = new PaymentMethod();
        existing.setId(id);
        when(paymentMethodRepository.findById(id)).thenReturn(Optional.of(existing));
        when(paymentMethodRepository.save(any(PaymentMethod.class))).thenAnswer(invocation -> invocation.getArgument(0));
        PaymentMethodRequest valid = new PaymentMethodRequest(
            UUID.randomUUID(), PaymentProvider.PAYPAL, "PAYID-12345", null, false, PaymentStatus.REVOKED);
        PaymentMethodRequest invalid = request(PaymentProvider.STRIPE, "invalid");

        assertEquals(PaymentStatus.REVOKED, paymentService.update(id, valid).getStatus());
        assertThrows(BadRequestException.class,
            () -> paymentService.update(id, invalid));

        UUID missingId = UUID.randomUUID();
        PaymentMethodRequest missingMethodRequest = request(PaymentProvider.STRIPE, "pm_card_visa");
        when(paymentMethodRepository.findById(missingId)).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class,
            () -> paymentService.update(missingId, missingMethodRequest));
    }

    @Test
    void delete_existing_deletesById() {
        UUID id = UUID.randomUUID();
        when(paymentMethodRepository.existsById(id)).thenReturn(true);

        paymentService.delete(id);

        verify(paymentMethodRepository).deleteById(id);
    }

    @Test
    void delete_missing_throwsNotFound() {
        UUID id = UUID.randomUUID();
        when(paymentMethodRepository.existsById(id)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> paymentService.delete(id));
        verify(paymentMethodRepository, never()).deleteById(id);
    }

    private PaymentMethodRequest request(PaymentProvider provider, String accountIdentifier) {
        return new PaymentMethodRequest(UUID.randomUUID(), provider, accountIdentifier, null, false, null);
    }
}
