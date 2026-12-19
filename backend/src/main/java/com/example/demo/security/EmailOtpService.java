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
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.HexFormat;
import java.util.Locale;

@Service
public class EmailOtpService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int CODE_TTL_MINUTES = 5;
    private static final int RESEND_DELAY_SECONDS = 30;
    private static final int MAX_ATTEMPTS = 5;

    private final UtilisateurRepository utilisateurRepository;
    private final JavaMailSender mailSender;
    private final Clock clock;
    private final String smtpUsername;
    private final String smtpPassword;
    private final String fromAddress;
    private final String hmacSecret;

    public EmailOtpService(
            UtilisateurRepository utilisateurRepository,
            JavaMailSender mailSender,
            Clock clock,
            @Value("${spring.mail.username:}") String smtpUsername,
            @Value("${spring.mail.password:}") String smtpPassword,
            @Value("${app.mail.from:}") String fromAddress,
            @Value("${app.jwt.secret:}") String hmacSecret
    ) {
        this.utilisateurRepository = utilisateurRepository;
        this.mailSender = mailSender;
        this.clock = clock;
        this.smtpUsername = smtpUsername;
        this.smtpPassword = smtpPassword;
        this.fromAddress = fromAddress;
        this.hmacSecret = hmacSecret;
    }

    @Transactional
    public void envoyerCode(Utilisateur utilisateur) {
        if (utilisateur.getEmail() == null || utilisateur.getEmail().isBlank()) {
            throw new EmailCodeException(HttpStatus.BAD_REQUEST,
                    "Aucune adresse e-mail n'est associée à ce compte.");
        }
        verifierConfigurationSmtp();

        LocalDateTime maintenant = LocalDateTime.now(clock);
        if (utilisateur.getCode2faEnvoyeLe() != null
                && utilisateur.getCode2faEnvoyeLe().plusSeconds(RESEND_DELAY_SECONDS).isAfter(maintenant)) {
            throw new EmailCodeException(HttpStatus.TOO_MANY_REQUESTS,
                    "Veuillez patienter 30 secondes avant de demander un autre code.");
        }

        String code = String.format(Locale.ROOT, "%06d", RANDOM.nextInt(1_000_000));
        utilisateur.setCode2faHash(calculerHmac(code));
        utilisateur.setCode2faExpireLe(maintenant.plusMinutes(CODE_TTL_MINUTES));
        utilisateur.setCode2faEnvoyeLe(maintenant);
        utilisateur.setCode2faTentatives(0);
        utilisateurRepository.save(utilisateur);

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(utilisateur.getEmail());
        message.setSubject("Votre code de connexion SGBIB");
        message.setText("Votre code de vérification SGBIB est : " + code
                + "\n\nCe code expire dans 5 minutes. Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.");
        try {
            mailSender.send(message);
        } catch (MailException exception) {
            throw new EmailCodeException(HttpStatus.SERVICE_UNAVAILABLE,
                    "L'e-mail de vérification n'a pas pu être envoyé. Vérifiez la configuration SMTP.");
        }
    }

    @Transactional(noRollbackFor = EmailCodeException.class)
    public void verifierCode(Utilisateur utilisateur, String code) {
        LocalDateTime maintenant = LocalDateTime.now(clock);
        if (utilisateur.getCode2faHash() == null
                || utilisateur.getCode2faExpireLe() == null
                || !utilisateur.getCode2faExpireLe().isAfter(maintenant)) {
            effacerCode(utilisateur);
            utilisateurRepository.save(utilisateur);
            throw new EmailCodeException(HttpStatus.BAD_REQUEST,
                    "Le code est invalide ou expiré. Reconnectez-vous pour en recevoir un nouveau.");
        }
        if (utilisateur.getCode2faTentatives() >= MAX_ATTEMPTS) {
            effacerCode(utilisateur);
            utilisateurRepository.save(utilisateur);
            throw new EmailCodeException(HttpStatus.TOO_MANY_REQUESTS,
                    "Trop de tentatives. Reconnectez-vous pour demander un nouveau code.");
        }

        String empreinteFournie = code != null && code.matches("\\d{6}") ? calculerHmac(code) : "";
        boolean valide = MessageDigest.isEqual(
                utilisateur.getCode2faHash().getBytes(StandardCharsets.US_ASCII),
                empreinteFournie.getBytes(StandardCharsets.US_ASCII)
        );
        if (!valide) {
            utilisateur.setCode2faTentatives(utilisateur.getCode2faTentatives() + 1);
            if (utilisateur.getCode2faTentatives() >= MAX_ATTEMPTS) {
                utilisateur.setCode2faHash(null);
                utilisateur.setCode2faExpireLe(null);
            }
            utilisateurRepository.save(utilisateur);
            throw new EmailCodeException(
                    utilisateur.getCode2faTentatives() >= MAX_ATTEMPTS
                            ? HttpStatus.TOO_MANY_REQUESTS : HttpStatus.BAD_REQUEST,
                    utilisateur.getCode2faTentatives() >= MAX_ATTEMPTS
                            ? "Trop de tentatives. Reconnectez-vous pour demander un nouveau code."
                            : "Code e-mail invalide."
            );
        }

        utilisateur.setCode2faHash(null);
        utilisateur.setCode2faExpireLe(null);
        utilisateur.setCode2faTentatives(0);
        utilisateurRepository.save(utilisateur);
    }

    private void verifierConfigurationSmtp() {
        if (smtpUsername.isBlank() || smtpPassword.isBlank() || fromAddress.isBlank()) {
            throw new EmailCodeException(HttpStatus.SERVICE_UNAVAILABLE,
                    "L'envoi des codes e-mail n'est pas configuré. Renseignez SMTP_USERNAME, SMTP_PASSWORD et SMTP_FROM.");
        }
        try {
            new InternetAddress(fromAddress, true).validate();
        } catch (AddressException exception) {
            throw new EmailCodeException(HttpStatus.SERVICE_UNAVAILABLE,
                    "L'adresse SMTP_FROM n'est pas valide.");
        }
        if (hmacSecret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new EmailCodeException(HttpStatus.SERVICE_UNAVAILABLE,
                    "JWT_SECRET doit contenir au moins 32 octets pour sécuriser les codes.");
        }
    }

    private String calculerHmac(String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(hmacSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(code.getBytes(StandardCharsets.US_ASCII)));
        } catch (Exception exception) {
            throw new IllegalStateException("Impossible de sécuriser le code de vérification.", exception);
        }
    }

    private void effacerCode(Utilisateur utilisateur) {
        utilisateur.setCode2faHash(null);
        utilisateur.setCode2faExpireLe(null);
        utilisateur.setCode2faTentatives(0);
    }
}
