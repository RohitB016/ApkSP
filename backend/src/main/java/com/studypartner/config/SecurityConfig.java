
package com.studypartner.config;

import java.util.Arrays;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import com.studypartner.security.ActivityDeviceAuthenticationFilter;
import com.studypartner.security.JwtAuthenticationFilter;
import com.studypartner.service.ActivityDeviceTokenService;

@Configuration
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final ActivityDeviceTokenService deviceTokenService;

    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String allowedOrigins;

    public SecurityConfig(
            JwtAuthenticationFilter jwtAuthenticationFilter,
            ActivityDeviceTokenService deviceTokenService) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.deviceTokenService = deviceTokenService;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();

        List<String> origins = Arrays.stream(allowedOrigins.split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toList();

        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(
                List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
        );
        configuration.setAllowedHeaders(
                List.of("Authorization", "Content-Type", "Accept")
        );
        configuration.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source =
                new UrlBasedCorsConfigurationSource();

        source.registerCorsConfiguration("/api/**", configuration);

        return source;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        ActivityDeviceAuthenticationFilter deviceFilter =
                new ActivityDeviceAuthenticationFilter(deviceTokenService);

        http
            .cors(cors ->
                cors.configurationSource(corsConfigurationSource())
            )
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(session ->
                session.sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
            .exceptionHandling(errors ->
                errors.authenticationEntryPoint(
                        new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED))
            )
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(
                        "/api/auth/register",
                        "/api/auth/login",
                        // without this every 404/409 is rewritten to an auth error
                        "/error"
                ).permitAll()
                .requestMatchers(
                        HttpMethod.POST,
                        "/api/activity-devices/pair"
                ).permitAll()
                .requestMatchers(
                        HttpMethod.POST,
                        "/api/activity-logs/device"
                ).hasRole("DEVICE")
                .requestMatchers(
                        HttpMethod.GET,
                        "/api/activity-devices/subjects"
                ).hasRole("DEVICE")
                .requestMatchers(
                        HttpMethod.POST,
                        "/api/live/heartbeat"
                ).hasRole("DEVICE")
                .anyRequest().authenticated()
            )
            .addFilterBefore(
                    jwtAuthenticationFilter,
                    UsernamePasswordAuthenticationFilter.class
            )
            .addFilterAfter(
                    deviceFilter,
                    JwtAuthenticationFilter.class
            );

        return http.build();
    }
}
