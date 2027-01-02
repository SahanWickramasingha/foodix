package com.foodix.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import com.foodix.service.RestaurantResolver;

@RestController
@RequestMapping("/api/v1")
public class CheckoutApi {
    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final RestaurantResolver restaurants;
    CheckoutApi(JdbcTemplate db, ObjectMapper json, RestaurantResolver restaurants) {
        this.db=db; this.json=json; this.restaurants=restaurants;
    }

    public record Item(@Positive int id, @Min(1) @Max(99) int quantity) {}
    public record Basket(@NotEmpty @Size(max=125) List<@NotNull @Valid Item> items,
                         @NotBlank @Size(max=100) String area) {}
    public record Line(int id,String name,int quantity,int priceMinor) {}
    public record Quote(List<Line> lines,int feeMinor,long totalMinor) {}
    public record Submission(@NotNull UUID key,@NotNull @Valid Basket basket,@NotNull Quote confirmed,
                             @NotBlank @Size(max=500) String address,@Pattern(regexp="[+0-9 ()-]{7,24}") @NotBlank String phone) {}
    public record Receipt(String reference) {}

    private String tenant(String slug) {
        return restaurants.resolve(slug == null ? RestaurantResolver.LEGACY_SLUG : slug).id();
    }

    private RestaurantApi.Settings settings(String restaurantId, boolean lock) throws JsonProcessingException {
        String sql="select settings::text from restaurant where id=?" + (lock ? " for update" : "");
        return json.readValue(db.queryForObject(sql,String.class,restaurantId),RestaurantApi.Settings.class);
    }

    @GetMapping({"/checkout/areas", "/restaurants/{slug}/checkout/areas"})
    public List<RestaurantApi.Area> areas(@PathVariable(required=false) String slug) throws JsonProcessingException {
        return settings(tenant(slug),false).deliveryAreas();
    }

    public record Details(String contact,String address,String hours) {}
    @GetMapping({"/checkout/restaurant", "/restaurants/{slug}/checkout/restaurant"})
    public Details details(@PathVariable(required=false) String slug) throws JsonProcessingException {
        var s=settings(tenant(slug),false);
        return new Details(s.contact(),s.pickupAddress(),s.openingHours());
    }

    @PostMapping({"/checkout/quote", "/restaurants/{slug}/checkout/quote"})
    @Transactional
    public Quote quote(@PathVariable(required=false) String slug, @Valid @RequestBody Basket basket) throws JsonProcessingException {
        String restaurantId=tenant(slug);
        return calculate(basket,settings(restaurantId,true),restaurantId);
    }

    private Quote calculate(Basket basket, RestaurantApi.Settings settings, String restaurantId) {
        String[] hours=settings.openingHours().split("-");
        if (hours.length!=2) throw conflict("Restaurant is closed.");
        LocalTime start=LocalTime.parse(hours[0]), end=LocalTime.parse(hours[1]);
        LocalTime now=LocalTime.now(ZoneId.of("Asia/Colombo"));
        boolean open=start.equals(end) || (start.isBefore(end) ? !now.isBefore(start) && now.isBefore(end)
            : !now.isBefore(start) || now.isBefore(end));
        if (!open) throw conflict("Restaurant is closed.");
        int fee=settings.deliveryAreas().stream().filter(a->a.name().equals(basket.area())).findFirst()
            .orElseThrow(()->conflict("Select a current delivery area.")).feeMinor();
        List<Line> lines=new ArrayList<>();
        Set<Integer> seen=new HashSet<>();
        long subtotal=0;
        for (Item item:basket.items()) {
            if (!seen.add(item.id())) throw conflict("Duplicate dish.");
            Line line=db.query("select name,price_minor from dish where restaurant_id=? and id=? and available for share",
                (r,n)->new Line(item.id(),r.getString(1),item.quantity(),r.getInt(2)),restaurantId,item.id())
                .stream().findFirst().orElseThrow(()->conflict("A dish is unavailable. Review your cart."));
            lines.add(line);
            subtotal+=(long)line.quantity()*line.priceMinor();
        }
        if (subtotal<settings.minimumMinor()) throw conflict("Cart is below the minimum delivery order.");
        return new Quote(lines,fee,subtotal+fee);
    }

    private ResponseStatusException conflict(String reason) { return new ResponseStatusException(HttpStatus.CONFLICT,reason); }

    @PostMapping({"/checkout/orders", "/restaurants/{slug}/checkout/orders"})
    @Transactional
    public Receipt place(@PathVariable(required=false) String slug, @Valid @RequestBody Submission order) throws JsonProcessingException {
        String restaurantId=tenant(slug);
        var settings=settings(restaurantId,true);
        String payload=json.writeValueAsString(order);
        var previous=db.query("select reference,request_payload=cast(? as jsonb) from kitchen_order where restaurant_id=? and request_key=?",
            (r,n)->{if (!r.getBoolean(2)) throw conflict("This order reference has already been used."); return new Receipt(r.getString(1));},
            payload,restaurantId,order.key());
        if (!previous.isEmpty()) return previous.get(0);
        Quote current=calculate(order.basket(),settings,restaurantId);
        if (!current.equals(order.confirmed())) throw conflict("Review the updated quote before confirming.");
        String reference="FX-"+UUID.randomUUID();
        long id=db.queryForObject("""
            insert into kitchen_order(restaurant_id,reference,request_key,request_payload,delivery_fee_minor)
            values (?,?,?,cast(? as jsonb),?) returning id
            """,Long.class,restaurantId,reference,order.key(),payload,current.feeMinor());
        int number=0;
        for (Line line:current.lines()) db.update("insert into order_line values (?,?,?,?,?)",
            id,++number,line.name(),line.quantity(),line.priceMinor());
        return new Receipt(reference);
    }
}
