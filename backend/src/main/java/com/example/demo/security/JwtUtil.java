package com.example.demo.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import com.example.demo.entity.RoleUtilisateur;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;

@Component
public class JwtUtil {

    private final SecretKey secretKey;
    private final String issuer;
    private final long expirationMs;

    public JwtUtil(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.issuer:bibu-library}") String issuer,
            @Value("${app.jwt.expiration-ms:86400000}") long expirationMs) {
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            throw new IllegalStateException("JWT_SECRET doit contenir au moins 32 octets");
        }
        this.secretKey = Keys.hmacShaKeyFor(keyBytes);
        this.issuer = issuer;
        this.expirationMs = expirationMs;
    }

    public String generateAuthenticationToken(String username, RoleUtilisateur role) {
        return createToken(username, role.name(), "AUTH", expirationMs);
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
                .issuer(issuer)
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
                .requireIssuer(issuer)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

}