package com.foodix.controller;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1")
public class RestaurantApi {
    private final JdbcTemplate db;
    private final ObjectMapper json;

    public RestaurantApi(JdbcTemplate db, ObjectMapper json) {
        this.db = db;
        this.json = json;
    }

    public record Account(String restaurantId, String role) {}
    public record Dish(int id, String name, String category, int priceMinor, boolean available,
                       String currency, String image, String imageAlt) {}
    public record DishEdit(@NotNull @PositiveOrZero Integer priceMinor, @NotNull Boolean available) {}
    public record Area(@NotBlank @Size(max=100) String name, @NotNull @PositiveOrZero Integer feeMinor) {}
    public record Settings(@NotNull @Size(max=500) String openingHours,
                           @NotNull @Size(max=500) String pickupAddress, @NotNull Boolean pickupEnabled,
                           @NotNull @Min(0) @Max(1440) Integer prepMinutes,
                           @NotNull @Size(max=100) List<@NotNull @Valid Area> deliveryAreas) {}
    public record Transition(@NotNull String status) {}

    @GetMapping("/csrf")
    public Map<String,String> csrf(CsrfToken token) { return Map.of("token", token.getToken()); }

    @GetMapping("/staff/me")
    public Account account(Principal user) {
        return db.queryForObject("select restaurant_id,role from staff where username=?",
            (r,n) -> new Account(r.getString(1), r.getString(2)), user.getName());
    }

    private List<Dish> dishes(String restaurant) {
        return db.query("""
            select id,name,category,price_minor,available,image,image_alt from dish
            where restaurant_id=? order by id
            """, (r,n) -> new Dish(r.getInt(1), r.getString(2), r.getString(3), r.getInt(4),
                r.getBoolean(5), "LKR", r.getString(6), r.getString(7)), restaurant);
    }

    @GetMapping("/foods")
    public List<Dish> publicMenu() { return dishes("foodix"); }

    @GetMapping("/owner/dishes")
    public List<Dish> ownerMenu(Principal user) { return dishes(account(user).restaurantId()); }

    @PutMapping("/owner/dishes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void editDish(Principal user, @PathVariable int id, @Valid @RequestBody DishEdit edit) {
        int changed = db.update("update dish set price_minor=?,available=? where restaurant_id=? and id=?",
            edit.priceMinor(), edit.available(), account(user).restaurantId(), id);
        if (changed == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @GetMapping("/owner/settings")
    public Settings settings(Principal user) throws JsonProcessingException {
        String value = db.queryForObject("select settings::text from restaurant where id=?",
            String.class, account(user).restaurantId());
        return json.readValue(value, Settings.class);
    }

    @PutMapping("/owner/settings")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveSettings(Principal user, @Valid @RequestBody Settings settings) throws JsonProcessingException {
        if (settings.pickupEnabled() && (settings.pickupAddress().isBlank() || settings.prepMinutes() < 1))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pickup requires an address and preparation time");
        db.update("update restaurant set settings=cast(? as jsonb) where id=?",
            json.writeValueAsString(settings), account(user).restaurantId());
    }

    @GetMapping("/staff/orders")
    public List<Map<String,Object>> orders(Principal user) {
        return db.queryForList("""
            select o.id,o.reference,o.status,o.created_at as "createdAt",
              string_agg(l.quantity || ' × ' || l.dish_name, ', ' order by l.line_number) as items,
              sum(l.quantity::bigint * l.price_minor) as "totalMinor"
            from kitchen_order o join order_line l on l.order_id=o.id
            where o.restaurant_id=? group by o.id order by o.created_at desc,o.id desc
            """, account(user).restaurantId());
    }

    @PutMapping("/kitchen/orders/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void advance(Principal user, @PathVariable long id, @Valid @RequestBody Transition change) {
        String previous = switch (change.status()) {
            case "ACCEPTED" -> "NEW";
            case "COMPLETED" -> "ACCEPTED";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        };
        String tenant = account(user).restaurantId();
        if (db.update("update kitchen_order set status=? where restaurant_id=? and id=? and status=?",
            change.status(), tenant, id, previous) == 1) return;
        boolean exists = Boolean.TRUE.equals(db.queryForObject(
            "select exists(select 1 from kitchen_order where restaurant_id=? and id=?)", Boolean.class, tenant,id));
        throw new ResponseStatusException(exists ? HttpStatus.CONFLICT : HttpStatus.NOT_FOUND);
    }
}
