package com.foodix.controller;

import java.security.Principal;
import java.util.List;
import java.util.Map;
import java.net.URI;
import java.net.URISyntaxException;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;
import com.foodix.service.RestaurantResolver;

@RestController
@RequestMapping("/api/v1")
public class RestaurantApi {
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final RestaurantResolver restaurants;

    public RestaurantApi(JdbcTemplate db, ObjectMapper json, RestaurantResolver restaurants) {
        this.db = db;
        this.json = json;
        this.restaurants = restaurants;
    }

    public record Account(String restaurantId, String role) {}
    public record Dish(int id, String name, String category, int priceMinor, boolean available,
                       String currency, String image, String imageAlt) {}
    public record DishEdit(@NotNull @PositiveOrZero Integer priceMinor, @NotNull Boolean available,
                           @Size(min=1,max=200) String name, @Size(min=1,max=100) String category) {}
    public record Area(@NotBlank @Size(max=100) String name, @NotNull @PositiveOrZero Integer feeMinor) {}
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Settings(@NotNull @Size(max=500) String openingHours,
                           @NotNull @Size(max=500) String pickupAddress, @NotNull Boolean pickupEnabled,
                           @NotNull @Min(0) @Max(1440) Integer prepMinutes,
                           @NotNull @Size(max=100) List<@NotNull @Valid Area> deliveryAreas,
                           @Size(max=200) String contact, @PositiveOrZero Integer minimumMinor) {
        public Settings { if (minimumMinor==null) minimumMinor=0; }
    }
    public record OwnerRestaurant(@NotBlank @Size(max=200) String name,
                                  @NotNull @Size(max=500) String logo,
                                  @NotNull @Pattern(regexp="#[0-9A-Fa-f]{6}") String primaryColor,
                                  @NotNull @Pattern(regexp="#[0-9A-Fa-f]{6}") String secondaryColor,
                                  @NotNull @Size(max=200) String contact,
                                  @NotNull @Size(max=500) String address,
                                  @NotNull @Size(max=500) String openingHours,
                                  @NotNull @Size(max=500) String pickupAddress,
                                  @NotNull Boolean pickupEnabled,
                                  @NotNull @Min(0) @Max(1440) Integer prepMinutes,
                                  @NotNull @Size(max=100) List<@NotNull @Valid Area> deliveryAreas,
                                  @NotNull @PositiveOrZero Integer minimumMinor) {
        Settings deliverySettings() {
            return new Settings(openingHours,pickupAddress,pickupEnabled,prepMinutes,deliveryAreas,contact,minimumMinor);
        }
    }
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
            select d.id,d.name,d.category,d.price_minor,d.available,d.image,d.image_alt,r.currency
            from dish d join restaurant r on r.id=d.restaurant_id
            where d.restaurant_id=? order by d.id
            """, (r,n) -> new Dish(r.getInt(1), r.getString(2), r.getString(3), r.getInt(4),
                r.getBoolean(5), r.getString(8), r.getString(6), r.getString(7)), restaurant);
    }

    @GetMapping("/foods")
    public List<Dish> publicMenu() { return dishes(restaurants.legacy().id()); }

    @GetMapping("/restaurants/{slug}")
    public RestaurantResolver.Restaurant restaurant(@PathVariable String slug) { return restaurants.resolve(slug); }

    @GetMapping("/restaurants/{slug}/foods")
    public List<Dish> restaurantMenu(@PathVariable String slug) {
        return dishes(restaurants.resolve(slug).id());
    }

    @GetMapping("/owner/dishes")
    public List<Dish> ownerMenu(Principal user) { return dishes(account(user).restaurantId()); }

    @PutMapping("/owner/dishes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void editDish(Principal user, @PathVariable int id, @Valid @RequestBody DishEdit edit) {
        if ((edit.name()!=null && edit.name().isBlank()) || (edit.category()!=null && edit.category().isBlank()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        int changed = db.update("update dish set price_minor=?,available=?,name=coalesce(?,name),category=coalesce(?,category) where restaurant_id=? and id=?",
            edit.priceMinor(), edit.available(), edit.name(), edit.category(), account(user).restaurantId(), id);
        if (changed == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @GetMapping("/owner/settings")
    public Settings settings(Principal user) throws JsonProcessingException {
        String value = db.queryForObject("select settings::text from restaurant where id=?",
            String.class, account(user).restaurantId());
        return json.readValue(value, Settings.class);
    }

    @GetMapping("/owner/restaurant")
    public OwnerRestaurant ownerRestaurant(Principal user) throws JsonProcessingException {
        return db.queryForObject("""
            select name,logo,primary_color,secondary_color,contact,address,settings::text
            from restaurant where id=?
            """, (r,n) -> {
                try {
                    Settings s=json.readValue(r.getString(7),Settings.class);
                    return new OwnerRestaurant(r.getString(1),r.getString(2),r.getString(3),r.getString(4),
                        r.getString(5),r.getString(6),s.openingHours(),s.pickupAddress(),s.pickupEnabled(),
                        s.prepMinutes(),s.deliveryAreas(),s.minimumMinor());
                } catch (JsonProcessingException e) { throw new IllegalStateException(e); }
            }, account(user).restaurantId());
    }

    @PutMapping("/owner/restaurant")
    @Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveOwnerRestaurant(Principal user, @Valid @RequestBody OwnerRestaurant restaurant) throws JsonProcessingException {
        if (!validLogo(restaurant.logo())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Use a local image path or HTTPS logo URL");
        if (contrast(restaurant.primaryColor(),"#000000") < 4.5 ||
            contrast(restaurant.secondaryColor(),"#ffffff") < 7 ||
            contrast(restaurant.primaryColor(),restaurant.secondaryColor()) < 4.5)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Choose colors with readable contrast");
        validateSettings(restaurant.deliverySettings());
        db.update("""
            update restaurant set name=?,logo=?,primary_color=?,secondary_color=?,contact=?,address=?,settings=settings || cast(? as jsonb)
            where id=?
            """,restaurant.name().trim(),restaurant.logo().trim(),restaurant.primaryColor(),restaurant.secondaryColor(),
            restaurant.contact().trim(),restaurant.address().trim(),json.writeValueAsString(restaurant.deliverySettings()),
            account(user).restaurantId());
    }

    private boolean validLogo(String logo) {
        if (logo.isEmpty()) return true;
        if (logo.matches("/images/[A-Za-z0-9_/-]+\\.(png|jpg|jpeg|webp|svg)")) return true;
        if (logo.contains("\\\\") || logo.chars().anyMatch(Character::isWhitespace)) return false;
        try {
            URI uri=new URI(logo);
            return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost()!=null && uri.getUserInfo()==null
                && uri.getFragment()==null && (uri.getPort()==-1 || uri.getPort()==443);
        } catch (URISyntaxException e) { return false; }
    }

    private double contrast(String a, String b) {
        return (Math.max(luminance(a),luminance(b))+0.05)/(Math.min(luminance(a),luminance(b))+0.05);
    }

    private double luminance(String color) {
        double[] weight={0.2126,0.7152,0.0722};
        double value=0;
        for (int i=0;i<3;i++) {
            double channel=Integer.parseInt(color.substring(1+i*2,3+i*2),16)/255.0;
            value+=weight[i]*(channel<=0.04045 ? channel/12.92 : Math.pow((channel+0.055)/1.055,2.4));
        }
        return value;
    }

    public record NewDish(@NotBlank @Size(max=200) String name, @NotBlank @Size(max=100) String category,
                          @NotNull @PositiveOrZero Integer priceMinor, @Positive int imageDishId) {}
    public record CategoryEdit(@NotBlank String previous, @NotBlank @Size(max=100) String name) {}

    @PostMapping("/owner/dishes")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addDish(Principal user,@Valid @RequestBody NewDish dish) {
        String tenant=account(user).restaurantId();
        int count=db.update("""
            insert into dish(restaurant_id,id,name,category,price_minor,available,image,image_alt)
            select restaurant_id,nextval('owner_dish_id'),?,?,?,false,image,image_alt from dish
            where restaurant_id=? and id=?
            """,dish.name().trim(),dish.category().trim(),dish.priceMinor(),tenant,dish.imageDishId());
        if (count==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @PutMapping("/owner/categories")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void renameCategory(Principal user,@Valid @RequestBody CategoryEdit category) {
        int changed=db.update("update dish set category=? where restaurant_id=? and category=?",
            category.name().trim(),account(user).restaurantId(),category.previous());
        if (changed==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @PutMapping("/owner/orders/{id}/cash")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void collectCash(Principal user,@PathVariable long id) {
        int changed=db.update("update kitchen_order set cash_status='COLLECTED' where restaurant_id=? and id=? and request_key is not null",
            account(user).restaurantId(),id);
        if (changed==0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }

    @PutMapping("/owner/settings")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void saveSettings(Principal user, @Valid @RequestBody Settings settings) throws JsonProcessingException {
        validateSettings(settings);
        db.update("update restaurant set settings=settings || cast(? as jsonb),contact=? where id=?",
            json.writeValueAsString(settings), settings.contact()==null ? "" : settings.contact(), account(user).restaurantId());
    }

    private void validateSettings(Settings settings) {
        if (settings.pickupEnabled() && (settings.pickupAddress().isBlank() || settings.prepMinutes() < 1))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pickup requires an address and preparation time");
        if (!settings.openingHours().isEmpty() && !settings.openingHours().matches("([01][0-9]|2[0-3]):[0-5][0-9]-([01][0-9]|2[0-3]):[0-5][0-9]"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use HH:mm-HH:mm");
        if (settings.deliveryAreas().stream().anyMatch(area -> area.name().isBlank()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Delivery area names are required");
        if (settings.deliveryAreas().stream().map(area -> area.name().trim().toLowerCase(java.util.Locale.ROOT))
            .distinct().count()!=settings.deliveryAreas().size())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Duplicate delivery area");
    }

    @GetMapping("/staff/orders")
    public List<Map<String,Object>> orders(Principal user) {
        return db.queryForList("""
            select o.id,o.reference,o.status,o.created_at as "createdAt",
              string_agg(l.quantity || ' × ' || l.dish_name, ', ' order by l.line_number) as items,
              sum(l.quantity::bigint * l.price_minor) + o.delivery_fee_minor as "totalMinor",
              o.cash_status as "cashStatus", o.request_payload->>'address' as address,
              o.request_payload->>'phone' as phone, o.request_payload #>> '{basket,area}' as area
            from kitchen_order o join order_line l on l.order_id=o.id
            where o.restaurant_id=? group by o.id order by o.created_at desc,o.id desc
            """, account(user).restaurantId());
    }

    @PutMapping("/kitchen/orders/{id}")
    @org.springframework.transaction.annotation.Transactional
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void advance(Principal user, @PathVariable long id, @Valid @RequestBody Transition change) {
        String previous = switch (change.status()) {
            case "ACCEPTED" -> "NEW";
            case "PREPARING" -> "ACCEPTED";
            case "READY" -> "PREPARING";
            case "OUT_FOR_DELIVERY" -> "READY";
            case "COMPLETED" -> "OUT_FOR_DELIVERY";
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        };
        String tenant = account(user).restaurantId();
        if (db.update("update kitchen_order set status=? where restaurant_id=? and id=? and status=?",
            change.status(), tenant, id, previous) == 1) {
            db.update("insert into order_status_event(order_id,status,changed_by) values (?,?,?)",
                id, change.status(), user.getName());
            return;
        }
        boolean exists = Boolean.TRUE.equals(db.queryForObject(
            "select exists(select 1 from kitchen_order where restaurant_id=? and id=?)", Boolean.class, tenant,id));
        throw new ResponseStatusException(exists ? HttpStatus.CONFLICT : HttpStatus.NOT_FOUND);
    }
}
