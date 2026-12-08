package com.travelplan.payment.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelplan.payment.dto.PaymentMethodRequest;
import com.travelplan.payment.dto.PaymentValidationRequest;
import com.travelplan.payment.model.PaymentMethod;
import com.travelplan.payment.model.PaymentProvider;
import com.travelplan.payment.model.PaymentStatus;
import com.travelplan.payment.repository.PaymentMethodRepository;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PaymentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private PaymentMethodRepository paymentMethodRepository;

    @Value("${app.jwt.secret}")
    private String jwtSecret;

    @BeforeEach
    void cleanDb() {
        paymentMethodRepository.deleteAll();
    }

    @Test
    void getPayments_unauthenticated_returns401() throws Exception {
        mockMvc.perform(get("/api/payments"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void getPayments_nonAdmin_returns403() throws Exception {
        String token = createToken("user@travelplan.local", "ROLE_USER");
        mockMvc.perform(get("/api/payments")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void getPayments_withoutUserFilterReturnsAllMethods() throws Exception {
        String token = createToken("admin@travelplan.local", "ROLE_ADMIN");
        PaymentMethod method = new PaymentMethod();
        method.setUserId(UUID.randomUUID());
        method.setProvider(PaymentProvider.STRIPE);
        method.setAccountIdentifier("pm_card_visa");
        method.setLabel("All users");
        paymentMethodRepository.save(method);

        mockMvc.perform(get("/api/payments").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].label").value("All users"));
    }

    @Test
    void createAndListPayment_asAdmin_returns201And200() throws Exception {
        String token = createToken("admin@travelplan.local", "ROLE_ADMIN");
        UUID userId = UUID.randomUUID();

        PaymentMethodRequest req = new PaymentMethodRequest(
            userId, PaymentProvider.PAYPAL, "admin@paypal-sandbox.com", "PayPal Sandbox", true, null);

        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + token)
                        .header("X-Trace-Id", "trace-pay-1")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andExpect(header().string("X-Trace-Id", "trace-pay-1"))
                .andExpect(jsonPath("$.provider").value("PAYPAL"))
                .andExpect(jsonPath("$.accountIdentifier").value("admin@paypal-sandbox.com"));

        mockMvc.perform(get("/api/payments")
                        .param("userId", userId.toString())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].label").value("PayPal Sandbox"));
    }

    @Test
    void createPayment_invalidStripeToken_returns400() throws Exception {
        String token = createToken("admin@travelplan.local", "ROLE_ADMIN");

        PaymentMethodRequest req = new PaymentMethodRequest(
            UUID.randomUUID(), PaymentProvider.STRIPE, "wrong_format", null, false, null);

        mockMvc.perform(post("/api/payments")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void getPaymentById_missing_returns404() throws Exception {
        String token = createToken("admin@travelplan.local", "ROLE_ADMIN");

        mockMvc.perform(get("/api/payments/" + UUID.randomUUID())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

            @Test
            void getUpdateAndDeletePayment_asAdminReturnsExpectedResponses() throws Exception {
            String token = createToken("admin@travelplan.local", "ROLE_ADMIN");
            PaymentMethod method = new PaymentMethod();
            method.setUserId(UUID.randomUUID());
            method.setProvider(PaymentProvider.STRIPE);
            method.setAccountIdentifier("pm_card_visa");
            method.setLabel("Original label");
            method.setStatus(PaymentStatus.ACTIVE);
            UUID id = paymentMethodRepository.save(method).getId();

            mockMvc.perform(get("/api/payments/{id}", id).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.label").value("Original label"));

                PaymentMethodRequest request = new PaymentMethodRequest(
                    method.getUserId(), PaymentProvider.PAYPAL, "buyer@sandbox.paypal.com", "Updated label", false,
                    PaymentStatus.INACTIVE);
            mockMvc.perform(put("/api/payments/{id}", id)
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.provider").value("PAYPAL"))
                .andExpect(jsonPath("$.accountIdentifier").value("buyer@sandbox.paypal.com"))
                .andExpect(jsonPath("$.status").value("INACTIVE"));

            mockMvc.perform(delete("/api/payments/{id}", id).header("Authorization", "Bearer " + token))
                .andExpect(status().isNoContent());
            }

            @Test
            void createPaymentWithMissingRequiredFieldsReturnsValidationDetails() throws Exception {
            String token = createToken("admin@travelplan.local", "ROLE_ADMIN");

            mockMvc.perform(post("/api/payments")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"accountIdentifier\":\"pm_card_visa\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.fieldErrors.userId").exists())
                .andExpect(jsonPath("$.fieldErrors.provider").exists());
            }

            @Test
            void malformedBearerTokenIsRejectedAsUnauthenticated() throws Exception {
            mockMvc.perform(get("/api/payments").header("Authorization", "Bearer invalid-token"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
            }

    @Test
    void validateSandbox_asAdmin_returns200() throws Exception {
        String token = createToken("admin@travelplan.local", "ROLE_ADMIN");

        PaymentValidationRequest req = new PaymentValidationRequest(PaymentProvider.STRIPE, "pm_card_visa");

        mockMvc.perform(post("/api/payments/validate")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valid").value(true))
                .andExpect(jsonPath("$.mode").value("SANDBOX"));
    }

    @Test
    void deletePayment_missing_returns404() throws Exception {
        String token = createToken("admin@travelplan.local", "ROLE_ADMIN");

        mockMvc.perform(delete("/api/payments/" + UUID.randomUUID())
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isNotFound());
    }

    private String createToken(String email, String role) {
        SecretKey key = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(email)
                .claim("role", role)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusSeconds(3600)))
                .signWith(key)
                .compact();
    }
}
