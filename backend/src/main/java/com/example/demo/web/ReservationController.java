package com.example.demo.web;

import com.example.demo.entity.Reservation;
import com.example.demo.entity.StatutReservation;
import com.example.demo.entity.Exemplaire;
import com.example.demo.entity.StatutExemplaire;
import com.example.demo.entity.RoleUtilisateur;
import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.AdherentRepository;
import com.example.demo.repository.ExemplaireRepository;
import com.example.demo.repository.OuvrageRepository;
import com.example.demo.repository.ReservationRepository;
import com.example.demo.service.EmpruntService;
import com.example.demo.service.ReservationService;
import com.example.demo.service.CertificatePdfService;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
public class ReservationController {

    private final ReservationRepository reservationRepository;
    private final AdherentRepository adherentRepository;
    private final OuvrageRepository ouvrageRepository;
    private final ExemplaireRepository exemplaireRepository;
    private final JdbcClient jdbc;
    private final EmpruntService empruntService;
    private final ReservationService reservationService;
    private final CertificatePdfService certificatePdfService;

    public record ReservationDTO(
            Integer id,
            String codeCertificat,
            Integer rangFifo,
            Integer idOuvrage,
            String titreOuvrage,
            Integer idAdherent,
            String adherentNom,
            Integer idExemplaire,
            LocalDateTime dateReservation,
            StatutReservation statutReservation,
            String codeBarresAttribue,
            LocalDateTime dateExpiration,
            Integer heuresRestantes
    ) {}

    public record CreateReservationRequest(
            @Positive Integer idAdherent,
            @NotNull @Positive Integer idOuvrage,
            @Positive Integer idExemplaire
    ) {}

    @GetMapping
    public List<ReservationDTO> lister(
            Authentication authentication,
            @RequestParam(required = false) Integer idOuvrage,
            @RequestParam(required = false) Integer idAdherent,
            @RequestParam(required = false) StatutReservation statut
    ) {
        if (authentication != null && authentication.getPrincipal() instanceof Utilisateur utilisateur
                && utilisateur.getRole() == RoleUtilisateur.ADHERENT) {
            if (utilisateur.getAdherent() == null) {
                throw new IllegalArgumentException("Aucun profil adhérent associé à ce compte");
            }
            idAdherent = utilisateur.getAdherent().getId();
        }
        StringBuilder sql = new StringBuilder("""
                SELECT r.id_reservation, r.code_certificat, r.id_ouvrage, o.titre AS titre_ouvrage,
                       r.id_adherent, CONCAT(a.nom, ' ', a.prenom) AS adherent_nom,
                       r.date_reservation, r.statut_reservation,
                       e.id_exemplaire AS id_exemplaire,
                       e.code_barres AS code_barres_attribue,
                       r.date_expiration,
                       CASE
                           WHEN r.statut_reservation = 'DISPONIBLE' AND r.date_expiration IS NOT NULL
                           THEN TIMESTAMPDIFF(HOUR, NOW(), r.date_expiration)
                           ELSE NULL
                       END AS heures_restantes,
                       CASE
                           WHEN r.statut_reservation = 'EN_ATTENTE'
                           THEN (
                               SELECT COUNT(*) + 1
                               FROM reserver r2
                               WHERE r2.id_ouvrage = r.id_ouvrage
                                 AND r2.statut_reservation = 'EN_ATTENTE'
                                 AND (r2.date_reservation < r.date_reservation
                                      OR (r2.date_reservation = r.date_reservation AND r2.id_reservation < r.id_reservation))
                           )
                           ELSE NULL
                       END AS rang_fifo
                FROM reserver r
                JOIN ouvrage o ON o.id_ouvrage = r.id_ouvrage
                JOIN adherent a ON a.id_adherent = r.id_adherent
                LEFT JOIN exemplaire e ON e.id_exemplaire = r.id_exemplaire_attribue
                WHERE 1=1
                """);

        if (idOuvrage != null) {
            sql.append(" AND r.id_ouvrage = ").append(idOuvrage);
        }
        if (idAdherent != null) {
            sql.append(" AND r.id_adherent = ").append(idAdherent);
        }
        if (statut != null) {
            sql.append(" AND r.statut_reservation = '").append(statut.name()).append("'");
        }

        sql.append(" ORDER BY r.date_reservation DESC");

        return jdbc.sql(sql.toString())
                .query((rs, i) -> new ReservationDTO(
                        rs.getInt("id_reservation"),
                        rs.getString("code_certificat"),
                        rs.getObject("rang_fifo", Integer.class),
                        rs.getInt("id_ouvrage"),
                        rs.getString("titre_ouvrage"),
                        rs.getInt("id_adherent"),
                        rs.getString("adherent_nom"),
                        rs.getObject("id_exemplaire", Integer.class),
                        rs.getObject("date_reservation", LocalDateTime.class),
                        StatutReservation.valueOf(rs.getString("statut_reservation")),
                        rs.getString("code_barres_attribue"),
                        rs.getObject("date_expiration", LocalDateTime.class),
                        rs.getObject("heures_restantes", Integer.class)
                ))
                .list();
    }

    @GetMapping("/{id}")
    public ReservationDTO obtenir(@PathVariable Integer id, Authentication authentication) {
        return lister(authentication, null, null, null).stream()
                .filter(r -> r.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Réservation introuvable"));
    }

    @GetMapping("/ouvrage/{ouvrageId}")
    public List<ReservationDTO> parOuvrage(@PathVariable Integer ouvrageId, Authentication authentication) {
        return lister(authentication, ouvrageId, null, null);
    }

    @GetMapping("/adherent/{adherentId}")
    public List<ReservationDTO> parAdherent(@PathVariable Integer adherentId, Authentication authentication) {
        if (authentication != null && authentication.getPrincipal() instanceof Utilisateur utilisateur
                && utilisateur.getRole() == RoleUtilisateur.ADHERENT
                && utilisateur.getAdherent() != null) {
            adherentId = utilisateur.getAdherent().getId();
        }
        return lister(authentication, null, adherentId, null);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ReservationDTO creer(Authentication authentication, @Valid @RequestBody CreateReservationRequest request) {
        Integer adherentId = request.idAdherent();
        if (authentication != null && authentication.getPrincipal() instanceof Utilisateur utilisateur
                && utilisateur.getRole() == RoleUtilisateur.ADHERENT) {
            if (utilisateur.getAdherent() == null) {
                throw new IllegalArgumentException("Aucun profil adhérent associé à ce compte");
            }
            if (adherentId == null) {
                adherentId = utilisateur.getAdherent().getId();
            }
        }
        if (adherentId == null) throw new IllegalArgumentException("Adherent introuvable");
        Reservation saved = reservationService.creer(request.idOuvrage(), adherentId, request.idExemplaire());
        return obtenir(saved.getId(), authentication);
    }

    @PatchMapping("/{id}/remettre")
    @Transactional
    public ReservationDTO remettre(@PathVariable Integer id, Authentication authentication) {
        Reservation reservation = reservationRepository.findForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Réservation introuvable"));

        if (reservation.getStatutReservation() != StatutReservation.DISPONIBLE) {
            throw new IllegalArgumentException("La réservation n'est pas en attente de retrait");
        }

        Exemplaire exemplaire = reservation.getExemplaireAttribue();
        if (exemplaire == null || exemplaire.getStatutExemplaire() != StatutExemplaire.RESERVE) {
            throw new IllegalArgumentException("Aucun exemplaire n'est attribué à cette réservation");
        }

        empruntService.emprunter(reservation.getAdherent().getId(), exemplaire.getCodeBarres());
        return obtenir(id, authentication);
    }

    @PatchMapping("/{id}/annuler")
    public ReservationDTO annuler(@PathVariable Integer id, Authentication authentication) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Réservation introuvable"));
        return obtenir(reservationService.annuler(id).getId(), authentication);
    }

    @GetMapping("/code/{code}")
    public ReservationDTO rechercherParCode(@PathVariable String code,
                                             Authentication authentication) {
        Reservation reservation = reservationRepository.findByCodeCertificat(code.trim().toUpperCase())
                .orElseThrow(() -> new IllegalArgumentException("Certificat de réservation introuvable"));
        if (authentication != null && authentication.getPrincipal() instanceof Utilisateur utilisateur
                && utilisateur.getRole() == RoleUtilisateur.ADHERENT
                && (utilisateur.getAdherent() == null
                    || !utilisateur.getAdherent().getId().equals(reservation.getAdherent().getId()))) {
            throw new IllegalArgumentException("Ce certificat appartient à un autre adhérent");
        }
        return obtenir(reservation.getId(), authentication);
    }

    @GetMapping("/{id}/certificat")
    public ResponseEntity<byte[]> certificat(@PathVariable Integer id,
                                              @RequestParam(defaultValue = "ADHERENT") String copie,
                                              Authentication authentication) {
        Reservation reservation = reservationRepository.findForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Réservation introuvable"));
        if (authentication != null && authentication.getPrincipal() instanceof Utilisateur utilisateur
                && utilisateur.getRole() == RoleUtilisateur.ADHERENT
                && (utilisateur.getAdherent() == null
                    || !utilisateur.getAdherent().getId().equals(reservation.getAdherent().getId()))) {
            throw new IllegalArgumentException("Ce certificat appartient à un autre adhérent");
        }
        String copieNormalisee = copie.trim().toUpperCase();
        if (!copieNormalisee.equals("ADHERENT") && !copieNormalisee.equals("BIBLIOTHECAIRE")) {
            throw new IllegalArgumentException("Copie de certificat invalide");
        }
        byte[] pdf = certificatePdfService.reservation(reservation, copieNormalisee);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("attachment", "reservation-" + reservation.getCodeCertificat() + "-" + copieNormalisee + ".pdf");
        headers.setCacheControl("no-store");
        return ResponseEntity.ok().headers(headers).body(pdf);
    }
}
