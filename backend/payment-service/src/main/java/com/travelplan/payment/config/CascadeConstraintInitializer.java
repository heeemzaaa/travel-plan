package com.travelplan.payment.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

@Component
@Profile("!test")
public class CascadeConstraintInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(CascadeConstraintInitializer.class);

    private final JdbcTemplate jdbcTemplate;

    public CascadeConstraintInitializer(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(String... args) {
        String sql = "DO $$ BEGIN "
                + "IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') "
                + "AND NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'fk_payment_methods_user') "
                + "THEN ALTER TABLE payment_methods ADD CONSTRAINT fk_payment_methods_user "
                + "FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE; "
                + "END IF; END $$;";
        try {
            jdbcTemplate.execute(sql);
            log.info("Verified ON DELETE CASCADE constraint fk_payment_methods_user");
        } catch (Exception ex) {
            log.warn("Could not apply fk_payment_methods_user yet: {}", ex.getMessage());
        }
    }
}
