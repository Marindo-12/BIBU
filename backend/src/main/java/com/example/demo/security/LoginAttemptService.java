package com.example.demo.security;

import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class LoginAttemptService {
    private static final int MAX_ECHECS = 5;
    private static final int DUREE_VERROUILLAGE_MINUTES = 30;

    private final UtilisateurRepository utilisateurs;
    private final Clock clock;

    @Transactional
    public boolean autoriserTentative(String identifiant) {
        Utilisateur utilisateur = utilisateurs.findForLoginAttempt(identifiant).orElse(null);
        if (utilisateur == null) return true;

        LocalDateTime maintenant = LocalDateTime.now(clock);
        LocalDateTime verrouillageJusqua = utilisateur.getVerrouillageConnexionJusqua();
        if (verrouillageJusqua != null && verrouillageJusqua.isAfter(maintenant)) {
            return false;
        }
        if (verrouillageJusqua != null) {
            utilisateur.setEchecsConnexion(0);
            utilisateur.setVerrouillageConnexionJusqua(null);
        }
        if (utilisateur.getEchecsConnexion() >= MAX_ECHECS) {
            utilisateur.setVerrouillageConnexionJusqua(maintenant.plusMinutes(DUREE_VERROUILLAGE_MINUTES));
            utilisateurs.save(utilisateur);
            return false;
        }

        utilisateur.setEchecsConnexion(utilisateur.getEchecsConnexion() + 1);
        utilisateurs.save(utilisateur);
        return true;
    }

    @Transactional
    public void enregistrerEchec(String identifiant) {
        Utilisateur utilisateur = utilisateurs.findForLoginAttempt(identifiant).orElse(null);
        if (utilisateur == null || utilisateur.getEchecsConnexion() < MAX_ECHECS) return;

        utilisateur.setVerrouillageConnexionJusqua(
                LocalDateTime.now(clock).plusMinutes(DUREE_VERROUILLAGE_MINUTES));
        utilisateurs.save(utilisateur);
    }

    @Transactional
    public void reinitialiserApresSucces(Integer utilisateurId) {
        utilisateurs.findForLoginAttemptById(utilisateurId).ifPresent(utilisateur -> {
            utilisateur.setEchecsConnexion(0);
            utilisateur.setVerrouillageConnexionJusqua(null);
            utilisateurs.save(utilisateur);
        });
    }
}
