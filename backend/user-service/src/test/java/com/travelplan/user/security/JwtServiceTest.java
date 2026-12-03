package com.travelplan.user.security;

import com.travelplan.user.model.Role;
import com.travelplan.user.model.User;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class JwtServiceTest {

    private static final String SECRET = "test-jwt-secret-key-that-is-at-least-32-bytes-long-for-hs256";

    private JwtService jwtService;

    @BeforeEach
    void setUp() {
        jwtService = new JwtService(SECRET, 3600);
    }

    @Test
    void generateTokenIncludesUserClaimsAndExpiration() {
        UUID userId = UUID.randomUUID();
        User user = new User();
        user.setId(userId);
        user.setEmail("user@example.com");
        user.setFullName("Test User");
        user.setRole(Role.ROLE_ADMIN);

        String token = jwtService.generateToken(user);
        Claims claims = jwtService.parseToken(token).orElseThrow();

        assertEquals("user@example.com", claims.getSubject());
        assertEquals(userId.toString(), claims.get("userId", String.class));
        assertEquals("ROLE_ADMIN", claims.get("role", String.class));
        assertEquals("Test User", claims.get("fullName", String.class));
        assertTrue(claims.getExpiration().after(claims.getIssuedAt()));
        assertEquals(3600, jwtService.getExpirationSeconds());
    }

    @Test
    void parseTokenRejectsMalformedAndIncorrectlySignedTokens() {
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setEmail("user@example.com");
        user.setFullName("Test User");
        user.setRole(Role.ROLE_USER);
        String validToken = jwtService.generateToken(user);

        assertFalse(jwtService.parseToken("not-a-jwt").isPresent());
        assertFalse(new JwtService("another-test-secret-that-is-also-32-bytes-long", 3600)
                .parseToken(validToken).isPresent());
    }
}