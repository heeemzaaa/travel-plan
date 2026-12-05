package com.travelplan.user.config;

import com.travelplan.user.model.Role;
import com.travelplan.user.model.User;
import com.travelplan.user.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminSeederTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Test
    void run_blankPassword_skipsSeeding() {
        AdminSeeder seeder = new AdminSeeder(userRepository, passwordEncoder, "admin@travelplan.local", "");

        seeder.run();

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void run_duplicateKeyOnConcurrentReplica_doesNotCrash() {
        when(userRepository.existsByRole(Role.ROLE_ADMIN)).thenReturn(false);
        when(passwordEncoder.encode("StrongPass123!")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenThrow(new DataIntegrityViolationException("duplicate key"));

        AdminSeeder seeder = new AdminSeeder(
                userRepository, passwordEncoder, "admin@travelplan.local", "StrongPass123!");

        assertDoesNotThrow(() -> seeder.run());
    }
}
