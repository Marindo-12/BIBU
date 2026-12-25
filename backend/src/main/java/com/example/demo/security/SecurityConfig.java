package com.example.demo.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;
import java.time.Clock;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity(prePostEnabled = true)
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.POST,
                                "/api/auth/password-reset/request",
                                "/api/auth/password-reset/confirm").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/ouvrages/couvertures/**").permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/auth/verify-2fa").hasRole("PREAUTH")
                        .requestMatchers(HttpMethod.POST, "/api/auth/resend-2fa").hasRole("PREAUTH")
                        .requestMatchers(HttpMethod.GET, "/api/2fa/status").hasAnyRole("ADMIN", "BIBLIOTHECAIRE", "ADHERENT")
                        .requestMatchers("/api/2fa/**").denyAll()
                        .requestMatchers("/api/admin/**").hasRole("ADMIN")
                        .requestMatchers("/api/portail").hasRole("ADHERENT")
                        .requestMatchers(HttpMethod.GET, "/api/ouvrages/**")
                            .hasAnyRole("ADHERENT", "ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.GET, "/api/auteurs/**")
                            .hasAnyRole("ADHERENT", "ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers("/api/dashboard", "/api/statistiques")
                            .hasAnyRole("ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers("/api/emprunts/**", "/api/retours/**")
                            .hasAnyRole("ADHERENT", "ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.GET, "/api/reservations/**")
                            .hasAnyRole("ADHERENT", "ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.PATCH, "/api/reservations/*/annuler")
                            .hasAnyRole("ADHERENT", "ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.PATCH, "/api/reservations/*/remettre")
                            .hasAnyRole("ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.GET, "/api/adherents/**")
                            .hasAnyRole("ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.POST, "/api/adherents/**", "/api/emprunts/**")
                            .hasAnyRole("ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.PATCH, "/api/adherents/**", "/api/emprunts/**", "/api/reservations/**")
                            .hasAnyRole("ADHERENT", "ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.POST, "/api/reservations/**")
                            .hasAnyRole("ADHERENT", "ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.POST, "/api/ouvrages/**", "/api/auteurs/**", "/api/exemplaires/**")
                            .hasAnyRole("ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.PUT, "/api/ouvrages/**", "/api/auteurs/**", "/api/exemplaires/**")
                            .hasAnyRole("ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.PATCH, "/api/ouvrages/**", "/api/exemplaires/**")
                            .hasAnyRole("ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.DELETE, "/api/ouvrages/**", "/api/auteurs/**")
                            .hasAnyRole("ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.GET, "/api/exemplaires/**")
                            .hasAnyRole("ADMIN", "BIBLIOTHECAIRE")
                        .requestMatchers(HttpMethod.POST, "/api/ouvrages/couvertures")
                            .hasAnyRole("ADMIN", "BIBLIOTHECAIRE")
                        .anyRequest().hasAnyRole("ADMIN", "BIBLIOTHECAIRE", "ADHERENT")
                )
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public FilterRegistrationBean<JwtAuthenticationFilter> jwtAuthenticationFilterRegistration(
            JwtAuthenticationFilter filter
    ) {
        // The filter is added to the security chain; prevent a second servlet-container registration.
        FilterRegistrationBean<JwtAuthenticationFilter> registration = new FilterRegistrationBean<>(filter);
        registration.setEnabled(false);
        return registration;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOriginPatterns(List.of(
                "http://localhost:5173",
                "http://127.0.0.1:5173",
                "http://192.168.*.*:5173",
                "https://*.trycloudflare.com",
                "https://*.ngrok-free.app"
        ));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("*"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }
}
