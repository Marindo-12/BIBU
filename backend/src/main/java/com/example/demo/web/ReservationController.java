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

    public record ReservationDTO(
            Integer id,
            Integer rangFifo,
            Integer idOuvrage,
            String titreOuvrage,
            Integer idAdherent,
            String adherentNom,
            LocalDateTime dateReservation,
            StatutReservation statutReservation,
            String codeBarresAttribue,
            LocalDateTime dateExpiration,
            Integer heuresRestantes
    ) {}

    public record CreateReservationRequest(
            @Positive Integer idAdherent,
            @NotNull @Positive Integer idOuvrage
    ) {}

    @GetMapping
    public List<ReservationDTO> lister(
            @RequestParam(required = false) Integer idOuvrage,
            @RequestParam(required = false) Integer idAdherent,
            @RequestParam(required = false) StatutReservation statut
    ) {
        StringBuilder sql = new StringBuilder("""
                SELECT r.id_reservation, r.id_ouvrage, o.titre AS titre_ouvrage,
                       r.id_adherent, CONCAT(a.nom, ' ', a.prenom) AS adherent_nom,
                       r.date_reservation, r.statut_reservation,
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
                        rs.getObject("rang_fifo", Integer.class),
                        rs.getInt("id_ouvrage"),
                        rs.getString("titre_ouvrage"),
                        rs.getInt("id_adherent"),
                        rs.getString("adherent_nom"),
                        rs.getObject("date_reservation", LocalDateTime.class),
                        StatutReservation.valueOf(rs.getString("statut_reservation")),
                        rs.getString("code_barres_attribue"),
                        rs.getObject("date_expiration", LocalDateTime.class),
                        rs.getObject("heures_restantes", Integer.class)
                ))
                .list();
    }

    @GetMapping("/{id}")
    public ReservationDTO obtenir(@PathVariable Integer id) {
        return lister(null, null, null).stream()
                .filter(r -> r.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Réservation introuvable"));
    }

    @GetMapping("/ouvrage/{ouvrageId}")
    public List<ReservationDTO> parOuvrage(@PathVariable Integer ouvrageId) {
        return lister(ouvrageId, null, null);
    }

    @GetMapping("/adherent/{adherentId}")
    public List<ReservationDTO> parAdherent(@PathVariable Integer adherentId) {
        return lister(null, adherentId, null);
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
            adherentId = utilisateur.getAdherent().getId();
            if (request.idAdherent() != null && !request.idAdherent().equals(adherentId)) {
                throw new IllegalArgumentException("Un adhérent ne peut réserver que pour son propre compte");
            }
        }
        if (adherentId == null || !adherentRepository.existsById(adherentId)) {
            throw new IllegalArgumentException("Adhérent introuvable");
        }
        final Integer reservationAdherentId = adherentId;
        if (!ouvrageRepository.existsById(request.idOuvrage())) {
            throw new IllegalArgumentException("Ouvrage introuvable");
        }

        // Vérifier si l'adhérent a déjà une réservation active pour cet ouvrage
        boolean dejaReserve = reservationRepository.existsByAdherentIdAndOuvrageIdAndStatutReservationIn(
                reservationAdherentId,
                request.idOuvrage(),
                List.of(StatutReservation.EN_ATTENTE, StatutReservation.DISPONIBLE));

        if (dejaReserve) {
            throw new IllegalArgumentException("Réservation déjà existante pour cet ouvrage");
        }

        Reservation reservation = new Reservation();
        reservation.setAdherent(adherentRepository.getReferenceById(reservationAdherentId));
        reservation.setOuvrage(ouvrageRepository.getReferenceById(request.idOuvrage()));
        reservation.setDateReservation(LocalDateTime.now());
        reservation.setStatutReservation(StatutReservation.EN_ATTENTE);

        Reservation saved = reservationRepository.save(reservation);
        return obtenir(saved.getId());
    }

    @PatchMapping("/{id}/remettre")
    @Transactional
    public ReservationDTO remettre(@PathVariable Integer id) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Réservation introuvable"));

        if (reservation.getStatutReservation() != StatutReservation.DISPONIBLE) {
            throw new IllegalArgumentException("La réservation n'est pas en attente de retrait");
        }

        Exemplaire exemplaire = reservation.getExemplaireAttribue();
        if (exemplaire == null || exemplaire.getStatutExemplaire() != StatutExemplaire.RESERVE) {
            throw new IllegalArgumentException("Aucun exemplaire n'est attribué à cette réservation");
        }

        empruntService.emprunter(reservation.getAdherent().getId(), exemplaire.getCodeBarres());
        return obtenir(id);
    }

    @PatchMapping("/{id}/annuler")
    public ReservationDTO annuler(@PathVariable Integer id, Authentication authentication) {
        Reservation reservation = reservationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Réservation introuvable"));
        if (authentication != null && authentication.getPrincipal() instanceof Utilisateur utilisateur
                && utilisateur.getRole() == RoleUtilisateur.ADHERENT
                && (utilisateur.getAdherent() == null
                    || !utilisateur.getAdherent().getId().equals(reservation.getAdherent().getId()))) {
            throw new IllegalArgumentException("Un adhérent ne peut annuler que sa propre réservation");
        }

        if (reservation.getStatutReservation() == StatutReservation.SATISFAITE
                || reservation.getStatutReservation() == StatutReservation.ANNULEE
                || reservation.getStatutReservation() == StatutReservation.EXPIREE) {
            throw new IllegalArgumentException("Impossible d'annuler cette réservation");
        }

        reservation.setStatutReservation(StatutReservation.ANNULEE);
        reservation.setDateAnnulation(LocalDateTime.now());

        // Libérer l'exemplaire si assigné
        if (reservation.getExemplaireAttribue() != null) {
            Exemplaire exemplaire = reservation.getExemplaireAttribue();
            exemplaire.setStatutExemplaire(StatutExemplaire.DISPONIBLE);
            exemplaireRepository.save(exemplaire);
            reservation.setExemplaireAttribue(null);
        }

        return obtenir(reservationRepository.save(reservation).getId());
    }
}