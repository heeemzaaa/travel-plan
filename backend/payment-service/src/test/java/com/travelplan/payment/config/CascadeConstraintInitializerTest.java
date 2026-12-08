package com.travelplan.payment.config;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class CascadeConstraintInitializerTest {

    @Test
    void runExecutesConstraintInitialization() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);

        new CascadeConstraintInitializer(jdbcTemplate).run();

        verify(jdbcTemplate).execute(contains("ON DELETE CASCADE"));
    }

    @Test
    void runContinuesWhenDatabaseIsNotReady() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        doThrow(new IllegalStateException("database unavailable"))
                .when(jdbcTemplate).execute(contains("DO $$ BEGIN"));

        new CascadeConstraintInitializer(jdbcTemplate).run();

        verify(jdbcTemplate).execute(contains("DO $$ BEGIN"));
    }
}
