package com.foodix.service;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class RestaurantResolver {
    public static final String LEGACY_SLUG = "foodix";
    private final JdbcTemplate db;

    public RestaurantResolver(JdbcTemplate db) { this.db = db; }

    public record Restaurant(String id, String slug, String name, String logo,
                             String primaryColor, String secondaryColor, String contact,
                             String address, String currency, boolean active) {}

    public Restaurant resolve(String slug) {
        if (slug == null || !slug.matches("[a-z0-9]+(-[a-z0-9]+)*"))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND);
        return db.query("""
            select id,slug,name,logo,primary_color,secondary_color,contact,address,currency,active
            from restaurant where slug=? and active=true
            """, (r,n) -> new Restaurant(r.getString(1), r.getString(2), r.getString(3),
                r.getString(4), r.getString(5), r.getString(6), r.getString(7),
                r.getString(8), r.getString(9), r.getBoolean(10)), slug)
            .stream().findFirst().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    public Restaurant legacy() { return resolve(LEGACY_SLUG); }
}
