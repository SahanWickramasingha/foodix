package com.foodix.service;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("dev")
public class DevelopmentFixtures implements ApplicationRunner {
    private final JdbcTemplate db;
    private final BCryptPasswordEncoder passwords;
    private final Environment env;

    public DevelopmentFixtures(JdbcTemplate db, BCryptPasswordEncoder passwords, Environment env) {
        this.db = db;
        this.passwords = passwords;
        this.env = env;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        db.update("insert into restaurant(id) values ('second-demo') on conflict do nothing");
        db.update("""
            update restaurant set settings=settings || cast(? as jsonb) where id='foodix'
            and settings='{"openingHours":"","pickupAddress":"","pickupEnabled":false,"prepMinutes":0,"deliveryAreas":[]}'::jsonb
            """, """
            {"openingHours":"00:00-00:00","contact":"DEV ONLY - Foodix test kitchen","minimumMinor":10000,
             "deliveryAreas":[{"name":"DEV ONLY - Colombo","feeMinor":15000}]}
            """);
        account("owner", "foodix", "OWNER", "FOODIX_OWNER_PASSWORD");
        account("kitchen", "foodix", "KITCHEN", "FOODIX_KITCHEN_PASSWORD");
        account("second-owner", "second-demo", "OWNER", "FOODIX_SECOND_OWNER_PASSWORD");
        fixture("foodix", "Chicken Kottu", 129000);
        fixture("second-demo", "Development special", 59000);
    }

    private void account(String username, String restaurant, String role, String key) {
        String password = env.getRequiredProperty(key);
        if (password.length() < 12) throw new IllegalArgumentException(key + " must contain at least 12 characters");
        db.update("insert into staff values (?,?,?,?) on conflict (username) do nothing",
            username, restaurant, passwords.encode(password), role);
    }

    private void fixture(String restaurant, String dish, int price) {
        db.update("""
            with added as (
                insert into kitchen_order (restaurant_id,reference) values (?, 'DEV-001')
                on conflict do nothing returning id
            ) insert into order_line select id,1,?,1,? from added
            """, restaurant, dish, price);
    }
}
