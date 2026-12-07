package com.travelplan.payment.service;

import com.travelplan.payment.dto.PaymentMethodRequest;
import com.travelplan.payment.dto.PaymentValidationResponse;
import com.travelplan.payment.exception.BadRequestException;
import com.travelplan.payment.exception.ResourceNotFoundException;
import com.travelplan.payment.model.PaymentMethod;
import com.travelplan.payment.model.PaymentProvider;
import com.travelplan.payment.model.PaymentStatus;
import com.travelplan.payment.repository.PaymentMethodRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentService.class);

    private final PaymentMethodRepository paymentMethodRepository;
    private final String stripeSecretKey;
    private final String paypalClientId;
    private final String paypalClientSecret;

    public PaymentService(
            PaymentMethodRepository paymentMethodRepository,
            @Value("${app.payment.stripe.secret-key}") String stripeSecretKey,
            @Value("${app.payment.paypal.client-id}") String paypalClientId,
            @Value("${app.payment.paypal.client-secret}") String paypalClientSecret) {
        this.paymentMethodRepository = paymentMethodRepository;
        this.stripeSecretKey = stripeSecretKey;
        this.paypalClientId = paypalClientId;
        this.paypalClientSecret = paypalClientSecret;
    }

    @Transactional(readOnly = true)
    public List<PaymentMethod> findAll(UUID userId) {
        if (userId != null) {
            return paymentMethodRepository.findByUserId(userId);
        }
        return paymentMethodRepository.findAll();
    }

    @Transactional(readOnly = true)
    public PaymentMethod findById(UUID id) {
        Optional<PaymentMethod> found = paymentMethodRepository.findById(id);
        if (found.isEmpty()) {
            throw new ResourceNotFoundException("Payment method not found: " + id);
        }
        return found.get();
    }

    @Transactional
    public PaymentMethod create(PaymentMethodRequest request) {
        PaymentValidationResponse validation = validateSandbox(request.getProvider(), request.getAccountIdentifier());
        if (!validation.isValid()) {
            throw new BadRequestException(validation.getMessage());
        }
        PaymentMethod method = new PaymentMethod();
        method.setUserId(request.getUserId());
        method.setProvider(request.getProvider());
        method.setAccountIdentifier(request.getAccountIdentifier().trim());
        method.setLabel(request.getLabel());
        method.setDefault(request.isDefault());
        method.setStatus(request.getStatus() != null ? request.getStatus() : PaymentStatus.ACTIVE);
        PaymentMethod saved = paymentMethodRepository.save(method);
        log.info("Created payment method id={}, provider={}, userId={}",
                saved.getId(), saved.getProvider(), saved.getUserId());
        return saved;
    }

    @Transactional
    public PaymentMethod update(UUID id, PaymentMethodRequest request) {
        PaymentMethod method = findById(id);
        PaymentValidationResponse validation = validateSandbox(request.getProvider(), request.getAccountIdentifier());
        if (!validation.isValid()) {
            throw new BadRequestException(validation.getMessage());
        }
        method.setUserId(request.getUserId());
        method.setProvider(request.getProvider());
        method.setAccountIdentifier(request.getAccountIdentifier().trim());
        method.setLabel(request.getLabel());
        method.setDefault(request.isDefault());
        if (request.getStatus() != null) {
            method.setStatus(request.getStatus());
        }
        PaymentMethod saved = paymentMethodRepository.save(method);
        log.info("Updated payment method id={}", saved.getId());
        return saved;
    }

    @Transactional
    public void delete(UUID id) {
        if (!paymentMethodRepository.existsById(id)) {
            throw new ResourceNotFoundException("Payment method not found: " + id);
        }
        paymentMethodRepository.deleteById(id);
        log.info("Deleted payment method id={}", id);
    }

    public PaymentValidationResponse validateSandbox(PaymentProvider provider, String accountIdentifier) {
        if (provider == null || accountIdentifier == null || accountIdentifier.isBlank()) {
            return new PaymentValidationResponse(false, provider, "SANDBOX", "Provider and account identifier are required");
        }
        String id = accountIdentifier.trim();
        if (provider == PaymentProvider.STRIPE) {
            if (stripeSecretKey == null || stripeSecretKey.isBlank()) {
                return new PaymentValidationResponse(false, provider, "SANDBOX", "Stripe sandbox key is not configured");
            }
            boolean validStripe = id.startsWith("pm_") || id.startsWith("tok_") || id.startsWith("card_");
            if (!validStripe || id.length() < 5) {
                return new PaymentValidationResponse(false, provider, "SANDBOX",
                        "Stripe identifier must start with pm_, tok_, or card_");
            }
            return new PaymentValidationResponse(true, provider, "SANDBOX", "Stripe sandbox method validated");
        }
        if (paypalClientId == null || paypalClientId.isBlank()
                || paypalClientSecret == null || paypalClientSecret.isBlank()) {
            return new PaymentValidationResponse(false, provider, "SANDBOX", "PayPal sandbox credentials are not configured");
        }
        boolean validPayPal = id.contains("@") || id.startsWith("PAYID-");
        if (!validPayPal) {
            return new PaymentValidationResponse(false, provider, "SANDBOX",
                    "PayPal identifier must be an email or PAYID- reference");
        }
        return new PaymentValidationResponse(true, provider, "SANDBOX", "PayPal sandbox account validated");
    }
}
