package com.foodix.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.http.HttpMethod;

@Configuration
public class StaffSecurity {
    @Bean
    BCryptPasswordEncoder passwords() { return new BCryptPasswordEncoder(); }

    @Bean
    UserDetailsService accounts(JdbcTemplate db) {
        return username -> db.query("select username,password_hash,role from staff where username=?",
            (rs, n) -> User.withUsername(rs.getString(1)).password(rs.getString(2))
                .roles(rs.getString(3)).build(), username).stream().findFirst()
            .orElseThrow(() -> new UsernameNotFoundException("Unknown account"));
    }

    @Bean
    SecurityFilterChain endpoints(HttpSecurity http) throws Exception {
        return http.authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/v1/health", "/api/v1/foods", "/api/v1/csrf").permitAll()
                .requestMatchers("/api/v1/checkout/**").permitAll()
                .requestMatchers(HttpMethod.GET, "/api/v1/restaurants/*", "/api/v1/restaurants/*/foods",
                    "/api/v1/restaurants/*/checkout/areas", "/api/v1/restaurants/*/checkout/restaurant").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/restaurants/*/checkout/quote",
                    "/api/v1/restaurants/*/checkout/orders").permitAll()
                .requestMatchers("/api/v1/owner/**").hasRole("OWNER")
                .requestMatchers("/api/v1/kitchen/**").hasRole("KITCHEN")
                .requestMatchers("/api/v1/staff/**").hasAnyRole("OWNER", "KITCHEN")
                .anyRequest().denyAll())
            .exceptionHandling(e -> e.authenticationEntryPoint((req,res,ex) -> res.setStatus(401)))
            .requestCache(c -> c.disable())
            .formLogin(f -> f.loginProcessingUrl("/api/v1/login")
                .successHandler((req,res,auth) -> res.setStatus(204))
                .failureHandler((req,res,err) -> res.setStatus(401)).permitAll())
            .logout(l -> l.logoutUrl("/api/v1/logout")
                .logoutSuccessHandler((req,res,auth) -> res.setStatus(204)))
            .build();
    }
}
