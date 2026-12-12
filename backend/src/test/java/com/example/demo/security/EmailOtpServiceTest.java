package com.example.demo.security;

import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.UtilisateurRepository;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class EmailOtpServiceTest {
    private static final String SECRET = "a-long-test-secret-key-at-least-32-bytes";
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-12T12:00:00Z"), ZoneOffset.UTC);

    @Test
    void sendsAndConsumesOneTimeCode() {
        UtilisateurRepository repository = mock(UtilisateurRepository.class);
        JavaMailSender mailSender = mock(JavaMailSender.class);
        when(repository.save(any(Utilisateur.class))).thenAnswer(call -> call.getArgument(0));
        EmailOtpService service = service(repository, mailSender);
        Utilisateur utilisateur = utilisateur();

        service.envoyerCode(utilisateur);

        var messageCaptor = org.mockito.ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(messageCaptor.capture());
        assertEquals("admin@example.test", messageCaptor.getValue().getTo()[0]);
        Matcher matcher = Pattern.compile("est : (\\d{6})").matcher(messageCaptor.getValue().getText());
        assertTrue(matcher.find());
        String code = matcher.group(1);
        assertNotEquals(code, utilisateur.getCode2faHash());

        assertDoesNotThrow(() -> service.verifierCode(utilisateur, code));
        assertNull(utilisateur.getCode2faHash());
        assertNull(utilisateur.getCode2faExpireLe());
    }

    @Test
    void locksCodeAfterFiveIncorrectAttempts() {
        UtilisateurRepository repository = mock(UtilisateurRepository.class);
        JavaMailSender mailSender = mock(JavaMailSender.class);
        when(repository.save(any(Utilisateur.class))).thenAnswer(call -> call.getArgument(0));
        EmailOtpService service = service(repository, mailSender);
        Utilisateur utilisateur = utilisateur();
        service.envoyerCode(utilisateur);

        var messageCaptor = org.mockito.ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender).send(messageCaptor.capture());
        Matcher matcher = Pattern.compile("est : (\\d{6})").matcher(messageCaptor.getValue().getText());
        assertTrue(matcher.find());
        String sentCode = matcher.group(1);
        String wrongCode = "000000".equals(sentCode) ? "000001" : "000000";

        for (int attempt = 1; attempt <= 5; attempt++) {
            EmailCodeException exception = assertThrows(
                    EmailCodeException.class, () -> service.verifierCode(utilisateur, wrongCode));
            assertEquals(attempt == 5 ? HttpStatus.TOO_MANY_REQUESTS : HttpStatus.BAD_REQUEST,
                    exception.getStatus());
        }
        assertNull(utilisateur.getCode2faHash());
    }

    @Test
    void enforcesResendDelay() {
        UtilisateurRepository repository = mock(UtilisateurRepository.class);
        JavaMailSender mailSender = mock(JavaMailSender.class);
        when(repository.save(any(Utilisateur.class))).thenAnswer(call -> call.getArgument(0));
        EmailOtpService service = service(repository, mailSender);
        Utilisateur utilisateur = utilisateur();
        service.envoyerCode(utilisateur);

        EmailCodeException exception = assertThrows(
                EmailCodeException.class, () -> service.envoyerCode(utilisateur));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, exception.getStatus());
        verify(mailSender, times(1)).send(any(SimpleMailMessage.class));
    }

    private EmailOtpService service(UtilisateurRepository repository, JavaMailSender mailSender) {
        return new EmailOtpService(
                repository, mailSender, CLOCK, "sender@example.test", "smtp-test-password",
                "sender@example.test", SECRET);
    }

    private Utilisateur utilisateur() {
        Utilisateur utilisateur = new Utilisateur();
        utilisateur.setEmail("admin@example.test");
        return utilisateur;
    }
}
