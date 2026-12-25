package com.foodix;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class RestaurantApiTest {
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate db;
    @Autowired org.flywaydb.core.Flyway flyway;
    long localOrder;
    long otherOrder;

    @BeforeEach
    void fixtures() {
        db.update("insert into restaurant(id) values ('test-a'),('test-b')");
        db.update("""
            insert into staff values ('test-cook','test-a','unused','KITCHEN'),
                ('test-owner','test-a','unused','OWNER'),('test-other','test-b','unused','OWNER')
            """);
        db.update("""
            insert into dish values ('test-a',1,'Dish','Soup',100,true,'',''),
                                    ('test-b',1,'Other dish','Soup',200,true,'','')
            """);
        localOrder = order("test-a");
        otherOrder = order("test-b");
    }

    private long order(String restaurant) {
        long id = db.queryForObject("insert into kitchen_order(restaurant_id,reference) values (?,?) returning id",
            Long.class, restaurant, restaurant);
        db.update("insert into order_line values (?,1,'Soup',2,15000)", id);
        return id;
    }

    @Test
    void ownersCanOnlyReadAndEditTheirRestaurant() throws Exception {
        var owner = user("test-owner").roles("OWNER");
        mvc.perform(get("/api/v1/owner/dishes").with(owner)).andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].name").value("Dish"));
        mvc.perform(put("/api/v1/owner/dishes/1").with(owner).with(csrf())
            .contentType("application/json").content("{\"priceMinor\":125,\"available\":false}"))
            .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/owner/dishes").with(user("test-other").roles("OWNER")))
            .andExpect(jsonPath("$[0].priceMinor").value(200)).andExpect(jsonPath("$[0].available").value(true));
        mvc.perform(get("/api/v1/staff/orders").with(owner)).andExpect(jsonPath("$.length()").value(1))
            .andExpect(jsonPath("$[0].id").value(localOrder));
        mvc.perform(get("/api/v1/owner/settings")).andExpect(status().isUnauthorized());
        mvc.perform(put("/api/v1/owner/settings").with(owner)).andExpect(status().isForbidden());
    }

    @Test
    void savedPilotDishAppearsOnStorefront() throws Exception {
        var owner = user("owner").roles("OWNER");
        mvc.perform(put("/api/v1/owner/dishes/1001").with(owner).with(csrf()).contentType("application/json")
            .content("{\"priceMinor\":98765,\"available\":false}")).andExpect(status().isNoContent());
        org.junit.jupiter.api.Assertions.assertEquals(0,flyway.migrate().migrationsExecuted);
        mvc.perform(get("/api/v1/foods")).andExpect(jsonPath("$.length()").value(125))
            .andExpect(jsonPath("$[0].priceMinor").value(98765)).andExpect(jsonPath("$[0].available").value(false));
        mvc.perform(get("/api/v1/owner/dishes").with(owner)).andExpect(jsonPath("$[0].priceMinor").value(98765));
    }

    @Test
    void ownerCanCreateDishRenameCategoryAndSaveSettings() throws Exception {
        var owner=user("test-owner").roles("OWNER");
        mvc.perform(post("/api/v1/owner/dishes").with(owner).with(csrf()).contentType("application/json")
            .content("{\"name\":\"Dev soup\",\"category\":\"Soup\",\"priceMinor\":12000,\"imageDishId\":1}"))
            .andExpect(status().isNoContent());
        mvc.perform(put("/api/v1/owner/categories").with(owner).with(csrf()).contentType("application/json")
            .content("{\"previous\":\"Soup\",\"name\":\"Hot soup\"}")).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/owner/dishes").with(owner)).andExpect(jsonPath("$[1].category").value("Hot soup"))
            .andExpect(jsonPath("$[1].available").value(false));
        mvc.perform(get("/api/v1/owner/dishes").with(user("test-other").roles("OWNER")))
            .andExpect(jsonPath("$[0].category").value("Soup"));
        mvc.perform(put("/api/v1/owner/settings").with(owner).with(csrf()).contentType("application/json")
            .content("""
            {"openingHours":"09:00-21:00","pickupAddress":"DEV ONLY","pickupEnabled":false,"prepMinutes":15,
             "contact":"DEV ONLY","minimumMinor":50000,"deliveryAreas":[{"name":"DEV ONLY","feeMinor":10000}]}
            """)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/owner/settings").with(owner)).andExpect(jsonPath("$.minimumMinor").value(50000));
    }

    @Test
    void quoteRejectsClosedRestaurantUnknownAreaAndSmallBasket() throws Exception {
        String basket="{\"items\":[{\"id\":1001,\"quantity\":1}],\"area\":\"DEV ONLY - Colombo\"}";
        String url="/api/v1/checkout/quote";
        mvc.perform(post(url).with(csrf()).contentType("application/json").content(basket.replace("Colombo","Unknown")))
            .andExpect(status().isConflict());
        db.update("update restaurant set settings=jsonb_set(settings,'{minimumMinor}','999999') where id='foodix'");
        mvc.perform(post(url).with(csrf()).contentType("application/json").content(basket)).andExpect(status().isConflict());
        db.update("""
            update restaurant set settings=settings || '{"minimumMinor":0,"openingHours":""}'::jsonb where id='foodix'
            """);
        mvc.perform(post(url).with(csrf()).contentType("application/json").content(basket)).andExpect(status().isConflict());
    }

    @Test
    void codOrderUsesSavedQuoteAndRetriesReturnSameOrder() throws Exception {
        String basket = "{\"items\":[{\"id\":1001,\"quantity\":2}],\"area\":\"DEV ONLY - Colombo\"}";
        String quote = mvc.perform(post("/api/v1/checkout/quote").with(csrf()).contentType("application/json").content(basket))
            .andExpect(status().isOk()).andExpect(jsonPath("$.totalMinor").value(393000)).andReturn().getResponse().getContentAsString();
        String body = "{\"basket\":"+basket+",\"confirmed\":"+quote+",\"key\":\""+java.util.UUID.randomUUID()
            +"\",\"address\":\"DEV ONLY test address\",\"phone\":\"0000000000\"}";
        db.update("update dish set price_minor=1 where restaurant_id='foodix' and id=1001");
        place(body,409);
        db.update("update dish set price_minor=189000 where restaurant_id='foodix' and id=1001");
        String receipt=place(body,200);
        db.update("update dish set available=false where restaurant_id='foodix' and id=1001");
        org.junit.jupiter.api.Assertions.assertEquals(receipt,place(body,200));
        org.junit.jupiter.api.Assertions.assertEquals(1,db.queryForObject(
            "select count(*) from kitchen_order where request_payload->>'address'='DEV ONLY test address'", Integer.class));
        mvc.perform(post("/api/v1/checkout/quote").with(csrf()).contentType("application/json").content(basket))
            .andExpect(status().isConflict());
    }

    private String place(String body,int expected) throws Exception {
        return mvc.perform(post("/api/v1/checkout/orders").with(csrf()).contentType("application/json").content(body))
            .andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
    }

    @Test
    void kitchenCanOnlyAdvanceItsOwnOrdersInSequence() throws Exception {
        var cook = user("test-cook").roles("KITCHEN");
        mvc.perform(get("/api/v1/owner/dishes").with(cook)).andExpect(status().isForbidden());
        transition(otherOrder, "ACCEPTED", 404);
        transition(localOrder, "COMPLETED", 409);
        transition(localOrder, "ACCEPTED", 204);
        transition(localOrder, "ACCEPTED", 409);
        transition(localOrder, "COMPLETED", 409);
        transition(localOrder, "PREPARING", 204);
        transition(localOrder, "READY", 204);
        transition(localOrder, "OUT_FOR_DELIVERY", 204);
        transition(localOrder, "COMPLETED", 204);
        org.junit.jupiter.api.Assertions.assertEquals(5, db.queryForObject(
            "select count(*) from order_status_event where order_id=? and changed_by='test-cook' and changed_at is not null",
            Integer.class, localOrder));
        mvc.perform(get("/api/v1/staff/orders").with(cook)).andExpect(jsonPath("$[0].status").value("COMPLETED"))
            .andExpect(jsonPath("$[0].totalMinor").value(30000));
    }

    private void transition(long id, String status, int expected) throws Exception {
        mvc.perform(put("/api/v1/kitchen/orders/" + id).with(user("test-cook").roles("KITCHEN")).with(csrf())
            .contentType("application/json").content("{\"status\":\"" + status + "\"}")).andExpect(status().is(expected));
    }
}
