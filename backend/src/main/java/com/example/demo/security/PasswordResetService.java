package com.example.demo.security;

import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.UtilisateurRepository;
import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

@Service
public class PasswordResetService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int TOKEN_TTL_MINUTES = 15;
    private static final int REQUEST_COOLDOWN_SECONDS = 60;

    private final UtilisateurRepository utilisateurs;
    private final JavaMailSender mailSender;
    private final PasswordEncoder passwordEncoder;
    private final AppareilFiableService appareilFiableService;
    private final PasswordPolicy passwordPolicy;
    private final Clock clock;
    private final String smtpUsername;
    private final String smtpPassword;
    private final String fromAddress;
    private final String frontendUrl;

    public PasswordResetService(
            UtilisateurRepository utilisateurs,
            JavaMailSender mailSender,
            PasswordEncoder passwordEncoder,
            AppareilFiableService appareilFiableService,
            PasswordPolicy passwordPolicy,
            Clock clock,
            @Value("${spring.mail.username:}") String smtpUsername,
            @Value("${spring.mail.password:}") String smtpPassword,
            @Value("${app.mail.from:}") String fromAddress,
            @Value("${app.frontend.url:http://localhost:5173}") String frontendUrl
    ) {
        this.utilisateurs = utilisateurs;
        this.mailSender = mailSender;
        this.passwordEncoder = passwordEncoder;
        this.appareilFiableService = appareilFiableService;
        this.passwordPolicy = passwordPolicy;
        this.clock = clock;
        this.smtpUsername = smtpUsername;
        this.smtpPassword = smtpPassword;
        this.fromAddress = fromAddress;
        this.frontendUrl = frontendUrl;
    }

    @Transactional
    public void demanderReinitialisation(String email) {
        verifierConfigurationSmtp();
        String adresse = email.trim().toLowerCase(Locale.ROOT);
        Utilisateur utilisateur = utilisateurs.findForPasswordResetByEmail(adresse).orElse(null);
        if (utilisateur == null) return;

        LocalDateTime maintenant = LocalDateTime.now(clock);
        LocalDateTime derniereDemande = utilisateur.getResetMotDePasseDemandeLe();
        if (derniereDemande != null
                && derniereDemande.plusSeconds(REQUEST_COOLDOWN_SECONDS).isAfter(maintenant)) {
            return;
        }

        byte[] aleatoire = new byte[32];
        RANDOM.nextBytes(aleatoire);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(aleatoire);
        utilisateur.setResetMotDePasseHash(hashToken(token));
        utilisateur.setResetMotDePasseExpireLe(maintenant.plusMinutes(TOKEN_TTL_MINUTES));
        utilisateur.setResetMotDePasseDemandeLe(maintenant);
        utilisateurs.save(utilisateur);

        String baseUrl = frontendUrl.replaceAll("/+$", "");
        String lien = baseUrl + "/reinitialiser-mot-de-passe?token=" + token;
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(utilisateur.getEmail());
        message.setSubject("Réinitialisation de votre mot de passe SGBIB");
        message.setText("Pour choisir un nouveau mot de passe, ouvrez ce lien :\n\n"
                + lien + "\n\nCe lien expire dans 15 minutes. "
                + "Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail.");
        try {
            mailSender.send(message);
        } catch (MailException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "L'e-mail de réinitialisation n'a pas pu être envoyé. Vérifiez la configuration SMTP.",
                    exception);
        }
    }

    @Transactional
    public void reinitialiserMotDePasse(String token, String nouveauMotDePasse) {
        LocalDateTime maintenant = LocalDateTime.now(clock);
        Utilisateur utilisateur = utilisateurs.findForPasswordResetByTokenHash(hashToken(token))
                .orElseThrow(PasswordResetService::lienInvalide);
        if (utilisateur.getResetMotDePasseExpireLe() == null
                || !utilisateur.getResetMotDePasseExpireLe().isAfter(maintenant)) {
            throw lienInvalide();
        }

        passwordPolicy.verifier(nouveauMotDePasse);
        utilisateur.setMotDePasseHash(passwordEncoder.encode(nouveauMotDePasse));
        utilisateur.setEchecsConnexion(0);
        utilisateur.setVerrouillageConnexionJusqua(null);
        utilisateur.setResetMotDePasseHash(null);
        utilisateur.setResetMotDePasseExpireLe(null);
        utilisateur.setResetMotDePasseDemandeLe(null);
        utilisateurs.save(utilisateur);
        appareilFiableService.revoquerTous(utilisateur.getId());
    }

    private void verifierConfigurationSmtp() {
        if (smtpUsername.isBlank() || smtpPassword.isBlank() || fromAddress.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "L'envoi des e-mails n'est pas configuré. Renseignez SMTP_USERNAME, SMTP_PASSWORD et SMTP_FROM.");
        }
        try {
            new InternetAddress(fromAddress, true).validate();
        } catch (AddressException exception) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "L'adresse SMTP_FROM n'est pas valide.", exception);
        }
    }

    private static String hashToken(String token) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.US_ASCII)));
        } catch (java.security.NoSuchAlgorithmException exception) {
            throw new IllegalStateException("Impossible de sécuriser le lien de réinitialisation.", exception);
        }
    }

    private static ResponseStatusException lienInvalide() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Ce lien de réinitialisation est invalide ou expiré. Demandez-en un nouveau.");
    }
}
