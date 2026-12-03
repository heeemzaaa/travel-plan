package com.travelplan.user.service;

import com.travelplan.user.dto.LoginRequest;
import com.travelplan.user.dto.LoginResponse;
import com.travelplan.user.dto.UserRequest;
import com.travelplan.user.dto.UserResponse;
import com.travelplan.user.exception.BadRequestException;
import com.travelplan.user.exception.ConflictException;
import com.travelplan.user.exception.ResourceNotFoundException;
import com.travelplan.user.exception.UnauthorizedException;
import com.travelplan.user.model.Role;
import com.travelplan.user.model.User;
import com.travelplan.user.repository.UserRepository;
import com.travelplan.user.security.JwtService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private UserService userService;

    @Test
    void authenticateReturnsBearerTokenForActiveUser() {
        User user = user("person@example.com", "encoded-password", Role.ROLE_USER, true);
        when(userRepository.findByEmailIgnoreCase("person@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "encoded-password")).thenReturn(true);
        when(jwtService.generateToken(user)).thenReturn("signed-token");
        when(jwtService.getExpirationSeconds()).thenReturn(3600L);

        LoginResponse response = userService.authenticate(new LoginRequest("person@example.com", "password123"));

        assertEquals("signed-token", response.token());
        assertEquals("Bearer", response.tokenType());
        assertEquals(3600, response.expiresIn());
        assertEquals("person@example.com", response.user().email());
    }

    @Test
    void authenticateRejectsInvalidCredentialsAndInactiveUsers() {
        User user = user("person@example.com", "encoded-password", Role.ROLE_USER, true);
        when(userRepository.findByEmailIgnoreCase("person@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong-password", "encoded-password")).thenReturn(false);
        assertThrows(UnauthorizedException.class,
                () -> userService.authenticate(new LoginRequest("person@example.com", "wrong-password")));

        user.setActive(false);
        assertThrows(UnauthorizedException.class,
                () -> userService.authenticate(new LoginRequest("person@example.com", "password123")));
        verify(jwtService, never()).generateToken(any(User.class));
    }

    @Test
    void createNormalizesEmailAndEncodesPassword() {
        UserRequest request = new UserRequest(" Person@Example.com ", "password123", " Person Name ",
                Role.ROLE_USER, null);
        when(userRepository.existsByEmailIgnoreCase("person@example.com")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("encoded-password");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });

        UserResponse response = userService.create(request);

        assertEquals("person@example.com", response.email());
        assertEquals("Person Name", response.fullName());
        assertEquals(Role.ROLE_USER, response.role());
        assertTrue(response.active());
        verify(passwordEncoder).encode("password123");
    }

    @Test
    void createRejectsMissingPasswordAndDuplicateEmail() {
        UserRequest missingPassword = new UserRequest("person@example.com", " ", "Person", Role.ROLE_USER, true);
        assertThrows(BadRequestException.class, () -> userService.create(missingPassword));
        verify(userRepository, never()).existsByEmailIgnoreCase(any());

        UserRequest duplicate = new UserRequest("person@example.com", "password123", "Person", Role.ROLE_USER, true);
        when(userRepository.existsByEmailIgnoreCase("person@example.com")).thenReturn(true);
        assertThrows(ConflictException.class, () -> userService.create(duplicate));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void updateRejectsMissingUsers() {
        UUID missingId = UUID.randomUUID();
        when(userRepository.findById(missingId)).thenReturn(Optional.empty());

        assertThrows(ResourceNotFoundException.class, () -> userService.update(missingId,
                new UserRequest("person@example.com", null, "Person", Role.ROLE_USER, true)));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void updateRejectsEmailAlreadyOwnedByAnotherUser() {
        UUID userId = UUID.randomUUID();
        User existing = user("current@example.com", "encoded-password", Role.ROLE_USER, true);
        existing.setId(userId);
        when(userRepository.findById(userId)).thenReturn(Optional.of(existing));
        when(userRepository.existsByEmailIgnoreCase("other@example.com")).thenReturn(true);

        assertThrows(ConflictException.class, () -> userService.update(userId,
                new UserRequest("other@example.com", null, "Person", Role.ROLE_USER, true)));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void deleteRejectsMissingUsers() {
        UUID missingId = UUID.randomUUID();
        when(userRepository.existsById(missingId)).thenReturn(false);

        assertThrows(ResourceNotFoundException.class, () -> userService.delete(missingId));
        verify(userRepository, never()).deleteById(eq(missingId));
    }

    private User user(String email, String passwordHash, Role role, boolean active) {
        User user = new User();
        user.setId(UUID.randomUUID());
        user.setEmail(email);
        user.setPasswordHash(passwordHash);
        user.setFullName("Person Name");
        user.setRole(role);
        user.setActive(active);
        return user;
    }
}