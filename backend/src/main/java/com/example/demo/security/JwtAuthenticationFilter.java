package com.example.demo.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtUtil jwtUtil;
    private final UtilisateurUserDetailsService userDetailsService;

    public JwtAuthenticationFilter(JwtUtil jwtUtil, UtilisateurUserDetailsService userDetailsService) {
        this.jwtUtil = jwtUtil;
        this.userDetailsService = userDetailsService;
    }

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        try {
            Claims claims = jwtUtil.parse(authHeader.substring(7));
            UserDetails user = userDetailsService.loadUserByUsername(claims.getSubject());
            if (user instanceof com.example.demo.entity.Utilisateur utilisateur) {
                utilisateur.setPrivileges(new java.util.HashSet<>(
                        userDetailsService.loadPrivileges(utilisateur.getId())
                ));
            }
            if (!user.isEnabled()) {
                SecurityContextHolder.clearContext();
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Compte désactivé");
                return;
            }
            String stage = claims.get("stage", String.class);
            String role = claims.get("role", String.class);
            var authorities = "PREAUTH".equals(stage)
                    ? java.util.List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_PREAUTH"))
                    : "AUTH".equals(stage) && role != null && user.getAuthorities().stream()
                            .anyMatch(authority -> authority.getAuthority().equals("ROLE_" + role))
                            ? user.getAuthorities()
                            : java.util.List.<org.springframework.security.core.GrantedAuthority>of();

            if (authorities.isEmpty()) {
                response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Jeton invalide");
                return;
            }

            var authentication = new UsernamePasswordAuthenticationToken(user, null, authorities);
            authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (JwtException | IllegalArgumentException | UsernameNotFoundException exception) {
            SecurityContextHolder.clearContext();
            response.sendError(HttpServletResponse.SC_UNAUTHORIZED, "Jeton invalide ou expiré");
            return;
        }
        filterChain.doFilter(request, response);
    }
}
