package com.example.demo.security;

import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.UtilisateurRepository;
import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class LoginAttemptServiceTest {
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-19T12:00:00Z"), ZoneOffset.UTC);

    @Test
    void locksAccountForThirtyMinutesAfterFiveFailedAttempts() {
        UtilisateurRepository repository = mock(UtilisateurRepository.class);
        Utilisateur user = utilisateur();
        when(repository.findForLoginAttempt("member")).thenReturn(Optional.of(user));
        when(repository.save(any(Utilisateur.class))).thenAnswer(call -> call.getArgument(0));
        LoginAttemptService service = new LoginAttemptService(repository, CLOCK);

        for (int attempt = 0; attempt < 5; attempt++) {
            assertTrue(service.autoriserTentative("member"));
        }
        service.enregistrerEchec("member");

        assertEquals(5, user.getEchecsConnexion());
        assertEquals(LocalDateTime.now(CLOCK).plusMinutes(30), user.getVerrouillageConnexionJusqua());
        assertFalse(service.autoriserTentative("member"));
    }

    @Test
    void allowsAnotherAttemptAfterLockExpires() {
        UtilisateurRepository repository = mock(UtilisateurRepository.class);
        Utilisateur user = utilisateur();
        user.setEchecsConnexion(5);
        user.setVerrouillageConnexionJusqua(LocalDateTime.now(CLOCK).plusMinutes(30));
        when(repository.findForLoginAttempt("member")).thenReturn(Optional.of(user));
        when(repository.save(any(Utilisateur.class))).thenAnswer(call -> call.getArgument(0));
        LoginAttemptService service = new LoginAttemptService(repository,
                Clock.offset(CLOCK, Duration.ofMinutes(31)));

        assertTrue(service.autoriserTentative("member"));

        assertEquals(1, user.getEchecsConnexion());
        assertNull(user.getVerrouillageConnexionJusqua());
    }

    @Test
    void successfulLoginClearsFailureCounterAndLock() {
        UtilisateurRepository repository = mock(UtilisateurRepository.class);
        Utilisateur user = utilisateur();
        user.setEchecsConnexion(4);
        user.setVerrouillageConnexionJusqua(LocalDateTime.now(CLOCK).plusMinutes(30));
        when(repository.findForLoginAttemptById(user.getId())).thenReturn(Optional.of(user));
        when(repository.save(any(Utilisateur.class))).thenAnswer(call -> call.getArgument(0));
        LoginAttemptService service = new LoginAttemptService(repository, CLOCK);

        service.reinitialiserApresSucces(user.getId());

        assertEquals(0, user.getEchecsConnexion());
        assertNull(user.getVerrouillageConnexionJusqua());
    }

    private Utilisateur utilisateur() {
        Utilisateur user = new Utilisateur();
        user.setId(5);
        user.setIdentifiant("member");
        return user;
    }
}
