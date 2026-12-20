package com.example.demo.web;

import com.example.demo.entity.Adherent;
import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.UtilisateurRepository;
import com.example.demo.security.AppareilFiableService;
import com.example.demo.security.PasswordPolicy;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Map;

@RestController
@RequestMapping("/api/profil")
@RequiredArgsConstructor
public class ProfilController {

    private final UtilisateurRepository utilisateurs;
    private final PasswordEncoder passwordEncoder;
    private final JdbcClient jdbc;
    private final AppareilFiableService appareilFiableService;
    private final PasswordPolicy passwordPolicy;

    public record ProfilDTO(Integer id, String identifiant, String nom, String prenom, String email,
                            String role, Integer adherentId, String numeroInscription,
                            String categorie, String statutAdherent, String telephone, String adresse,
                            boolean alertesRetards, boolean alertesReservations,
                            String theme, String langue, String palette) {}
    public record ProfilRequest(@NotBlank @Size(max = 100) String nom,
                                @NotBlank @Size(max = 100) String prenom,
                                @NotBlank @Email @Size(max = 100) String email,
                                @Size(max = 20) String telephone,
                                @Size(max = 255) String adresse,
                                boolean alertesRetards, boolean alertesReservations,
                                @Pattern(regexp = "light|dark|system") String theme,
                                @Pattern(regexp = "fr|en|ar") String langue,
                                @Pattern(regexp = "ocean|indigo|terracotta") String palette) {}
    private record Preferences(boolean alertesRetards, boolean alertesReservations,
                               String theme, String langue, String palette) {}
    public record MotDePasseRequest(@NotBlank String motDePasseActuel,
                                   @NotBlank @Size(min = 12, max = 72) String nouveauMotDePasse) {}

    @GetMapping
    @Transactional(readOnly = true)
    public ProfilDTO obtenir(org.springframework.security.core.Authentication auth) {
        return dto(utilisateur(auth));
    }

    @PutMapping
    @Transactional
    public ProfilDTO modifier(org.springframework.security.core.Authentication auth,
                              @Valid @RequestBody ProfilRequest request) {
        Utilisateur user = utilisateur(auth);
        boolean emailPris = utilisateurs.findByIdentifiantIgnoreCaseOrEmailIgnoreCase(
                request.email(), request.email()).filter(existing -> !existing.getId().equals(user.getId())).isPresent();
        if (emailPris) throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette adresse e-mail est déjà utilisée.");

        user.setNom(request.nom().trim());
        user.setPrenom(request.prenom().trim());
        user.setEmail(request.email().trim());
        Adherent adherent = user.getAdherent();
        if (adherent != null) {
            adherent.setNom(user.getNom());
            adherent.setPrenom(user.getPrenom());
            adherent.setEmail(user.getEmail());
            adherent.setTelephone(clean(request.telephone()));
            adherent.setAdresse(clean(request.adresse()));
        }
        utilisateurs.save(user);
        jdbc.sql("INSERT INTO preference_notification " +
                        "(id_utilisateur, alertes_retards, alertes_reservations, theme, langue, palette) " +
                        "VALUES (:id, :retards, :reservations, COALESCE(:theme, 'system'), " +
                        "COALESCE(:langue, 'fr'), COALESCE(:palette, 'ocean')) " +
                        "ON DUPLICATE KEY UPDATE " +
                        "alertes_retards = VALUES(alertes_retards), alertes_reservations = VALUES(alertes_reservations), " +
                        "theme = COALESCE(:theme, theme), langue = COALESCE(:langue, langue), " +
                        "palette = COALESCE(:palette, palette)")
                .param("id", user.getId()).param("retards", request.alertesRetards())
                .param("reservations", request.alertesReservations()).param("theme", request.theme())
                .param("langue", request.langue()).param("palette", request.palette()).update();
        return dto(user);
    }

    @PutMapping("/mot-de-passe")
    @Transactional
    public Map<String, String> changerMotDePasse(org.springframework.security.core.Authentication auth,
                                                  @Valid @RequestBody MotDePasseRequest request) {
        Utilisateur user = utilisateur(auth);
        if (!passwordEncoder.matches(request.motDePasseActuel(), user.getMotDePasseHash())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Le mot de passe actuel est incorrect.");
        }
        if (passwordEncoder.matches(request.nouveauMotDePasse(), user.getMotDePasseHash())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Choisissez un mot de passe différent de l’actuel.");
        }
        passwordPolicy.verifier(request.nouveauMotDePasse());
        user.setMotDePasseHash(passwordEncoder.encode(request.nouveauMotDePasse()));
        utilisateurs.save(user);
        appareilFiableService.revoquerTous(user.getId());
        return Map.of("message", "Mot de passe modifié avec succès.");
    }

    private Utilisateur utilisateur(org.springframework.security.core.Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof Utilisateur principal)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }
        return utilisateurs.findById(principal.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    private ProfilDTO dto(Utilisateur user) {
        Adherent a = user.getAdherent();
        Preferences prefs = jdbc.sql("SELECT alertes_retards, alertes_reservations, theme, langue, palette " +
                        "FROM preference_notification WHERE id_utilisateur = :id")
                .param("id", user.getId()).query((rs, row) -> new Preferences(
                        rs.getBoolean("alertes_retards"), rs.getBoolean("alertes_reservations"),
                        rs.getString("theme"), rs.getString("langue"), rs.getString("palette")))
                .optional().orElse(new Preferences(true, true, "system", "fr", "ocean"));
        return new ProfilDTO(user.getId(), user.getIdentifiant(), user.getNom(), user.getPrenom(), user.getEmail(),
                user.getRole().name(), a == null ? null : a.getId(),
                a == null ? null : a.getNumeroInscription(),
                a == null || a.getCategorie() == null ? user.getRole().name() : a.getCategorie().getNomCategorie(),
                a == null || a.getStatutAdherent() == null ? null : a.getStatutAdherent().name(),
                a == null ? null : a.getTelephone(), a == null ? null : a.getAdresse(),
                prefs.alertesRetards(), prefs.alertesReservations(), prefs.theme(), prefs.langue(), prefs.palette());
    }

    private static String clean(String value) { return value == null || value.isBlank() ? null : value.trim(); }
}
