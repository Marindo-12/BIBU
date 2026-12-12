package com.example.demo.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import com.example.demo.entity.RoleUtilisateur;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Component
public class JwtUtil {

    private final JwtProperties jwtProperties;
    private final SecretKey secretKey;

    public JwtUtil(JwtProperties jwtProperties) {
        this.jwtProperties = jwtProperties;
        byte[] keyBytes = jwtProperties.getSecret().getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET doit contenir au moins 32 octets");
        }
        this.secretKey = Keys.hmacShaKeyFor(keyBytes);
    }

    public String generateAuthenticationToken(String username, RoleUtilisateur role) {
        return createToken(username, role.name(), "AUTH", jwtProperties.getExpirationMs());
    }

    public String generatePreAuthenticationToken(String username) {
        return createToken(username, null, "PREAUTH", 5 * 60 * 1000L);
    }

    private String createToken(String username, String role, String stage, long lifetimeMs) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + lifetimeMs);

        var builder = Jwts.builder()
                .subject(username)
                .claim("stage", stage)
                .issuer(jwtProperties.getIssuer())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(secretKey);
        if (role != null) {
            builder.claim("role", role);
        }
        return builder.compact();
    }

    public Claims parse(String token) {
        return Jwts.parser()
                .verifyWith(secretKey)
                .requireIssuer(jwtProperties.getIssuer())
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

}