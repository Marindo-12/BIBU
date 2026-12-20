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
import org.springframework.security.web.access.expression.WebExpressionAuthorizationManager;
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
                        .requestMatchers("/api/admin/utilisateurs/**")
                            .access(new WebExpressionAuthorizationManager("hasRole('ADMIN') and hasAuthority('PERM_GERER_COMPTES')"))
                        .requestMatchers(HttpMethod.GET, "/api/admin/categories")
                            .access(new WebExpressionAuthorizationManager("hasAuthority('PERM_GERER_CONFIGURATION') or hasAuthority('PERM_GERER_ADHERENTS')"))
                        .requestMatchers("/api/admin/**").hasAuthority("PERM_GERER_CONFIGURATION")
                        .requestMatchers("/api/portail").hasRole("ADHERENT")
                        .requestMatchers(HttpMethod.GET, "/api/ouvrages/**")
                            .access(new WebExpressionAuthorizationManager("hasRole('ADHERENT') or hasAuthority('PERM_GERER_CATALOGUE') or hasAuthority('PERM_GERER_CIRCULATION')"))
                        .requestMatchers(HttpMethod.GET, "/api/auteurs/**")
                            .access(new WebExpressionAuthorizationManager("hasRole('ADHERENT') or hasAuthority('PERM_GERER_CATALOGUE')"))
                        .requestMatchers("/api/dashboard")
                            .hasAuthority("PERM_VOIR_TABLEAU")
                        .requestMatchers("/api/statistiques")
                            .hasAuthority("PERM_VOIR_STATISTIQUES")
                        .requestMatchers("/api/emprunts/**")
                            .hasAuthority("PERM_GERER_CIRCULATION")
                        .requestMatchers(HttpMethod.GET, "/api/reservations/**")
                            .access(new WebExpressionAuthorizationManager("hasRole('ADHERENT') or hasAuthority('PERM_GERER_CIRCULATION')"))
                        .requestMatchers(HttpMethod.PATCH, "/api/reservations/*/annuler")
                            .access(new WebExpressionAuthorizationManager("hasRole('ADHERENT') or hasAuthority('PERM_GERER_CIRCULATION')"))
                        .requestMatchers(HttpMethod.GET, "/api/adherents/**")
                            .access(new WebExpressionAuthorizationManager("hasAuthority('PERM_GERER_ADHERENTS') or hasAuthority('PERM_GERER_CIRCULATION')"))
                        .requestMatchers(HttpMethod.POST, "/api/adherents/**")
                            .hasAuthority("PERM_GERER_ADHERENTS")
                        .requestMatchers(HttpMethod.PATCH, "/api/adherents/**")
                            .hasAuthority("PERM_GERER_ADHERENTS")
                        .requestMatchers(HttpMethod.POST, "/api/emprunts/**", "/api/retours/**")
                            .hasAuthority("PERM_GERER_CIRCULATION")
                        .requestMatchers(HttpMethod.PATCH, "/api/emprunts/**")
                            .hasAuthority("PERM_GERER_CIRCULATION")
                        .requestMatchers(HttpMethod.POST, "/api/reservations/**")
                            .access(new WebExpressionAuthorizationManager("hasRole('ADHERENT') or hasAuthority('PERM_GERER_CIRCULATION')"))
                        .requestMatchers(HttpMethod.PATCH, "/api/reservations/**")
                            .hasAuthority("PERM_GERER_CIRCULATION")
                        .requestMatchers(HttpMethod.POST, "/api/ouvrages/**", "/api/auteurs/**", "/api/exemplaires/**")
                            .hasAuthority("PERM_GERER_CATALOGUE")
                        .requestMatchers(HttpMethod.PUT, "/api/ouvrages/**", "/api/auteurs/**", "/api/exemplaires/**")
                            .hasAuthority("PERM_GERER_CATALOGUE")
                        .requestMatchers(HttpMethod.PATCH, "/api/ouvrages/**", "/api/exemplaires/**")
                            .hasAuthority("PERM_GERER_CATALOGUE")
                        .requestMatchers(HttpMethod.DELETE, "/api/ouvrages/**")
                            .hasAuthority("PERM_GERER_CATALOGUE")
                        .requestMatchers(HttpMethod.DELETE, "/api/auteurs/**")
                            .hasAuthority("PERM_GERER_CATALOGUE")
                        .requestMatchers(HttpMethod.GET, "/api/exemplaires/**")
                            .hasAuthority("PERM_GERER_CATALOGUE")
                        .requestMatchers(HttpMethod.POST, "/api/ouvrages/couvertures")
                            .hasAuthority("PERM_GERER_CATALOGUE")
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
