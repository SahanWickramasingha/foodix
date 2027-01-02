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
        db.update("""
            insert into restaurant(id,slug,name,contact,address,logo,primary_color,secondary_color,settings)
            values ('second-demo','second-demo','DEV ONLY - Spice Corner','DEV ONLY - Spice Corner contact',
                    'DEV ONLY - Spice Corner address','/images/brands/spice-corner.svg','#ffd166','#28180e',cast(? as jsonb)),
                   ('third-demo','third-demo','DEV ONLY - Garden Table','DEV ONLY - Garden Table contact',
                    'DEV ONLY - Garden Table address','/images/brands/garden-table.svg','#62d6a8','#0d2730',cast(? as jsonb))
            on conflict (id) do nothing
            """, """
            {"openingHours":"00:00-00:00","pickupAddress":"DEV ONLY - Spice Corner address",
             "pickupEnabled":false,"prepMinutes":0,"contact":"DEV ONLY - Spice Corner contact",
             "minimumMinor":10000,"deliveryAreas":[{"name":"DEV ONLY - Central","feeMinor":12000}]}
            """, """
            {"openingHours":"00:00-00:00","pickupAddress":"DEV ONLY - Garden Table address",
             "pickupEnabled":false,"prepMinutes":0,"contact":"DEV ONLY - Garden Table contact",
             "minimumMinor":20000,"deliveryAreas":[{"name":"DEV ONLY - North","feeMinor":18000}]}
            """);
        db.update("""
            update restaurant set settings=cast(? as jsonb) where id='second-demo'
            and settings='{"openingHours":"","pickupAddress":"","pickupEnabled":false,"prepMinutes":0,"deliveryAreas":[]}'::jsonb
            """, """
            {"openingHours":"00:00-00:00","pickupAddress":"DEV ONLY - Spice Corner address",
             "pickupEnabled":false,"prepMinutes":0,"contact":"DEV ONLY - Spice Corner contact",
             "minimumMinor":10000,"deliveryAreas":[{"name":"DEV ONLY - Central","feeMinor":12000}]}
            """);
        db.update("update restaurant set name='DEV ONLY - Spice Corner' where id='second-demo' and name='second-demo'");
        db.update("""
            update restaurant set contact='DEV ONLY - Spice Corner contact',
                address='DEV ONLY - Spice Corner address'
            where id='second-demo' and contact='' and address=''
            """);
        db.update("""
            update restaurant set logo='/images/brands/spice-corner.svg',primary_color='#ffd166',secondary_color='#28180e'
            where id='second-demo' and logo='' and primary_color='#ff7a00' and secondary_color='#050505'
            """);
        db.update("""
            update restaurant set logo='/images/brands/garden-table.svg',primary_color='#62d6a8',secondary_color='#0d2730'
            where id='third-demo' and logo='' and primary_color='#ff7a00' and secondary_color='#050505'
            """);
        db.update("""
            update restaurant set settings=settings || cast(? as jsonb) where id='foodix'
            and settings='{"openingHours":"","pickupAddress":"","pickupEnabled":false,"prepMinutes":0,"deliveryAreas":[]}'::jsonb
            """, """
            {"openingHours":"00:00-00:00","contact":"DEV ONLY - Foodix test kitchen","minimumMinor":10000,
             "deliveryAreas":[{"name":"DEV ONLY - Colombo","feeMinor":15000}]}
            """);
        db.update("""
            update restaurant set contact=coalesce(settings->>'contact','')
            where id='foodix' and contact=''
            """);
        account("owner", "foodix", "OWNER", "FOODIX_OWNER_PASSWORD");
        account("kitchen", "foodix", "KITCHEN", "FOODIX_KITCHEN_PASSWORD");
        account("second-owner", "second-demo", "OWNER", "FOODIX_SECOND_OWNER_PASSWORD");
        db.update("""
            insert into dish(restaurant_id,id,name,category,price_minor,available,image,image_alt) values
              ('second-demo',2001,'DEV ONLY - Spiced rice','Mains',59000,true,'/images/menu/1001.webp','Spiced rice'),
              ('second-demo',2002,'DEV ONLY - Iced tea','Drinks',25000,true,'/images/menu/1119.webp','Iced tea'),
              ('third-demo',3001,'DEV ONLY - Garden bowl','Bowls',64000,true,'/images/menu/1012.webp','Garden bowl'),
              ('third-demo',3002,'DEV ONLY - Fruit drink','Drinks',22000,true,'/images/menu/1121.webp','Fruit drink')
            on conflict (restaurant_id,id) do nothing
            """);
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
