package com.travelplan.payment.exception;

import com.travelplan.payment.dto.ApiError;
import com.travelplan.payment.security.TraceIdFilter;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.slf4j.MDC;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;

import java.lang.reflect.Method;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @AfterEach
    void clearMdc() {
        MDC.clear();
    }

    @Test
    void mapsNotFoundAndBadRequestToApiErrorResponses() {
        HttpServletRequest request = new MockHttpServletRequest("GET", "/api/payments/unknown");
        MDC.put(TraceIdFilter.MDC_TRACE_ID, "trace-test");

        ResponseEntity<ApiError> notFound = handler.handleNotFound(
                new ResourceNotFoundException("missing payment"), request);
        ResponseEntity<ApiError> badRequest = handler.handleBadRequest(
                new BadRequestException("invalid payment"), request);

        assertEquals(HttpStatus.NOT_FOUND, notFound.getStatusCode());
        assertEquals("missing payment", notFound.getBody().message());
        assertEquals("trace-test", notFound.getBody().traceId());
        assertEquals(HttpStatus.BAD_REQUEST, badRequest.getStatusCode());
        assertEquals("invalid payment", badRequest.getBody().message());
        assertNull(badRequest.getBody().fieldErrors());
    }

    @Test
    void mapsValidationFieldErrorsAndRequestPath() throws Exception {
        BeanPropertyBindingResult bindingResult = new BeanPropertyBindingResult(new Object(), "request");
        bindingResult.addError(new FieldError("request", "accountIdentifier", "Account identifier is required"));
        Method method = TestEndpoint.class.getDeclaredMethod("submit", String.class);
        MethodArgumentNotValidException exception = new MethodArgumentNotValidException(
                new MethodParameter(method, 0), bindingResult);

        ResponseEntity<ApiError> response = handler.handleValidation(exception,
                new MockHttpServletRequest("POST", "/api/payments"));

        assertEquals(HttpStatus.BAD_REQUEST, response.getStatusCode());
        assertEquals("Validation failed", response.getBody().message());
        assertEquals("/api/payments", response.getBody().path());
        assertEquals(Map.of("accountIdentifier", "Account identifier is required"),
            response.getBody().fieldErrors());
    }

    private static class TestEndpoint {
        void submit(String value) {
            // Supplies a method parameter for the validation exception.
        }
    }
}
