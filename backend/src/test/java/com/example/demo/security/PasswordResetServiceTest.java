package com.example.demo.security;

import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.UtilisateurRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.Optional;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class PasswordResetServiceTest {
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-19T12:00:00Z"), ZoneOffset.UTC);

    @Test
    void sendsSingleUseResetLinkAndChangesPassword() throws Exception {
        UtilisateurRepository repository = mock(UtilisateurRepository.class);
        JavaMailSender mailSender = mock(JavaMailSender.class);
        AppareilFiableService trustedDevices = mock(AppareilFiableService.class);
        Utilisateur user = utilisateur();
        user.setEchecsConnexion(5);
        user.setVerrouillageConnexionJusqua(LocalDateTime.now(CLOCK).plusMinutes(20));
        when(repository.findForPasswordResetByEmail("member@example.test")).thenReturn(Optional.of(user));
        when(repository.save(any(Utilisateur.class))).thenAnswer(call -> call.getArgument(0));
        PasswordResetService service = service(repository, mailSender, trustedDevices);

        service.demanderReinitialisation(" Member@example.test ");

        var mailCaptor = org.mockito.ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(mailCaptor.capture());
        assertEquals("member@example.test", mailCaptor.getValue().getTo()[0]);
        Matcher matcher = Pattern.compile("token=([A-Za-z0-9_-]+)").matcher(mailCaptor.getValue().getText());
        assertTrue(matcher.find());
        String token = matcher.group(1);
        assertNotEquals(token, user.getResetMotDePasseHash());
        assertEquals(hash(token), user.getResetMotDePasseHash());
        assertEquals(LocalDateTime.now(CLOCK).plusMinutes(15), user.getResetMotDePasseExpireLe());

        when(repository.findForPasswordResetByTokenHash(user.getResetMotDePasseHash())).thenReturn(Optional.of(user));
        service.reinitialiserMotDePasse(token, "Secure-New-Password-2026!");

        assertTrue(new BCryptPasswordEncoder().matches("Secure-New-Password-2026!", user.getMotDePasseHash()));
        assertEquals(0, user.getEchecsConnexion());
        assertNull(user.getVerrouillageConnexionJusqua());
        assertNull(user.getResetMotDePasseHash());
        assertNull(user.getResetMotDePasseExpireLe());
        verify(trustedDevices).revoquerTous(user.getId());
    }

    @Test
    void doesNotRevealWhetherEmailHasAnAccount() {
        UtilisateurRepository repository = mock(UtilisateurRepository.class);
        JavaMailSender mailSender = mock(JavaMailSender.class);
        when(repository.findForPasswordResetByEmail("unknown@example.test")).thenReturn(Optional.empty());

        assertDoesNotThrow(() -> service(repository, mailSender, mock(AppareilFiableService.class))
                .demanderReinitialisation("unknown@example.test"));

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void rejectsExpiredResetToken() throws Exception {
        UtilisateurRepository repository = mock(UtilisateurRepository.class);
        Utilisateur user = utilisateur();
        user.setResetMotDePasseExpireLe(LocalDateTime.now(CLOCK).minusSeconds(1));
        when(repository.findForPasswordResetByTokenHash(any())).thenReturn(Optional.of(user));
        PasswordResetService service = service(repository, mock(JavaMailSender.class), mock(AppareilFiableService.class));

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.reinitialiserMotDePasse("expired-token", "Secure-New-Password-2026!"));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(repository, never()).save(any(Utilisateur.class));
    }

    @Test
    void enforcesRequestCooldown() {
        UtilisateurRepository repository = mock(UtilisateurRepository.class);
        JavaMailSender mailSender = mock(JavaMailSender.class);
        Utilisateur user = utilisateur();
        user.setResetMotDePasseDemandeLe(LocalDateTime.now(CLOCK).minusSeconds(30));
        when(repository.findForPasswordResetByEmail("member@example.test")).thenReturn(Optional.of(user));

        assertDoesNotThrow(() -> service(repository, mailSender, mock(AppareilFiableService.class))
                .demanderReinitialisation("member@example.test"));

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
        verify(repository, never()).save(any(Utilisateur.class));
    }

    private PasswordResetService service(
            UtilisateurRepository repository,
            JavaMailSender mailSender,
            AppareilFiableService trustedDevices
    ) {
        return new PasswordResetService(
                repository, mailSender, new BCryptPasswordEncoder(), trustedDevices,
                new PasswordPolicy(), CLOCK,
                "sender@example.test", "smtp-test-password", "sender@example.test",
                "http://localhost:5173");
    }

    private Utilisateur utilisateur() {
        Utilisateur user = new Utilisateur();
        user.setId(7);
        user.setEmail("member@example.test");
        user.setMotDePasseHash(new BCryptPasswordEncoder().encode("old-password"));
        return user;
    }

    private static String hash(String token) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                .digest(token.getBytes(StandardCharsets.US_ASCII)));
    }
}
