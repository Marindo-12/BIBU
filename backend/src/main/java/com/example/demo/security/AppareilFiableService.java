package com.example.demo.security;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;

@Service
@RequiredArgsConstructor
public class AppareilFiableService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int DUREE_JOURS = 30;

    private final JdbcClient jdbc;
    private final Clock clock;

    @Transactional
    public boolean estFiable(Integer utilisateurId, String token) {
        if (token == null || token.length() > 100) return false;
        String empreinte = empreinte(token);
        LocalDateTime maintenant = LocalDateTime.now(clock);
        jdbc.sql("DELETE FROM appareil_fiable WHERE id_utilisateur = :id AND date_expiration <= :maintenant")
                .param("id", utilisateurId).param("maintenant", maintenant).update();
        int correspondances = jdbc.sql("SELECT COUNT(*) FROM appareil_fiable WHERE id_utilisateur = :id " +
                        "AND empreinte_token = :empreinte AND date_expiration > :maintenant")
                .param("id", utilisateurId).param("empreinte", empreinte).param("maintenant", maintenant)
                .query(Integer.class).single();
        if (correspondances == 0) return false;
        jdbc.sql("UPDATE appareil_fiable SET derniere_utilisation = :maintenant WHERE empreinte_token = :empreinte")
                .param("maintenant", maintenant).param("empreinte", empreinte).update();
        return true;
    }

    @Transactional
    public String memoriser(Integer utilisateurId) {
        byte[] aleatoire = new byte[32];
        RANDOM.nextBytes(aleatoire);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(aleatoire);
        LocalDateTime maintenant = LocalDateTime.now(clock);
        jdbc.sql("INSERT INTO appareil_fiable (id_utilisateur, empreinte_token, date_creation, date_expiration, derniere_utilisation) " +
                        "VALUES (:id, :empreinte, :maintenant, :expiration, :maintenant)")
                .param("id", utilisateurId).param("empreinte", empreinte(token)).param("maintenant", maintenant)
                .param("expiration", maintenant.plusDays(DUREE_JOURS)).update();
        return token;
    }

    @Transactional
    public void revoquerTous(Integer utilisateurId) {
        jdbc.sql("DELETE FROM appareil_fiable WHERE id_utilisateur = :id")
                .param("id", utilisateurId).update();
    }

    private static String empreinte(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.US_ASCII)));
        } catch (Exception exception) {
            throw new IllegalStateException("Impossible de sécuriser l’appareil de confiance.", exception);
        }
    }
}
