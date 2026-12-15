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
    void kitchenCanOnlyAdvanceItsOwnOrdersInSequence() throws Exception {
        var cook = user("test-cook").roles("KITCHEN");
        mvc.perform(get("/api/v1/owner/dishes").with(cook)).andExpect(status().isForbidden());
        transition(otherOrder, "ACCEPTED", 404);
        transition(localOrder, "COMPLETED", 409);
        transition(localOrder, "ACCEPTED", 204);
        transition(localOrder, "ACCEPTED", 409);
        transition(localOrder, "COMPLETED", 204);
        mvc.perform(get("/api/v1/staff/orders").with(cook)).andExpect(jsonPath("$[0].status").value("COMPLETED"))
            .andExpect(jsonPath("$[0].totalMinor").value(30000));
    }

    private void transition(long id, String status, int expected) throws Exception {
        mvc.perform(put("/api/v1/kitchen/orders/" + id).with(user("test-cook").roles("KITCHEN")).with(csrf())
            .contentType("application/json").content("{\"status\":\"" + status + "\"}")).andExpect(status().is(expected));
    }
}
