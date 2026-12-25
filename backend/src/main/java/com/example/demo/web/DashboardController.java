package com.example.demo.web;

import com.example.demo.entity.StatutEmprunt;
import com.example.demo.entity.StatutReservation;
import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.AdherentRepository;
import com.example.demo.repository.EmpruntRepository;
import com.example.demo.repository.ExemplaireRepository;
import com.example.demo.repository.OuvrageRepository;
import com.example.demo.repository.ReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class DashboardController {

    private final JdbcClient jdbc;
    private final AdherentRepository adherentRepository;
    private final ExemplaireRepository exemplaireRepository;
    private final EmpruntRepository empruntRepository;
    private final ReservationRepository reservationRepository;
    private final OuvrageRepository ouvrageRepository;

    // ==================== DASHBOARD ====================

    public record DashboardData(
            Kpis kpis,
            List<ReservationPrets> reservationsPrets,
            List<OverdueLoan> overdueLoans,
            List<Activite> activites,
            List<SerieSemaine> serieSemaine
    ) {}

    public record Kpis(
            long totalOuvrages,
            long totalExemplaires,
            long exemplairesDisponibles,
            double tauxDisponibilite,
            long empruntsEnCours,
            long empruntsEnRetard,
            long reservationsActives,
            long totalAdherents
    ) {}

    public record ReservationPrets(
            Integer id,
            String titreOuvrage,
            String adherentNom,
            String codeBarres,
            Integer heuresRestantes,
            LocalDateTime dateExpiration
    ) {}

    public record OverdueLoan(
            Integer id,
            Integer idAdherent,
            String adherentNom,
            String numeroInscription,
            String titreOuvrage,
            String codeBarres,
            LocalDateTime dateRetourPrevue,
            long joursRetard
    ) {}

    public record Activite(
            Integer id,
            String type,
            String titre,
            String detail,
            String heure
    ) {}

    public record SerieSemaine(
            String jour,
            long emprunts,
            long retours
    ) {}

    @GetMapping("/dashboard")
    public DashboardData dashboard() {
        // KPIs
        long totalOuvrages = ouvrageRepository.count();
        long totalExemplaires = exemplaireRepository.count();
        long exemplairesDisponibles = exemplaireRepository.countByStatutExemplaire(com.example.demo.entity.StatutExemplaire.DISPONIBLE);
        double tauxDisponibilite = totalExemplaires > 0 ? (double) exemplairesDisponibles / totalExemplaires * 100 : 0;
        long empruntsEnCours = empruntRepository.countByStatutEmprunt(StatutEmprunt.EN_COURS);
        long empruntsEnRetard = jdbc.sql("""
                SELECT COUNT(*) FROM emprunter
                WHERE statut_emprunt = 'EN_COURS' AND date_retour_prevue < NOW()
                """)
                .query(Long.class)
                .single();
        long reservationsActives = reservationRepository.countByStatutReservationIn(
                List.of(StatutReservation.EN_ATTENTE, StatutReservation.DISPONIBLE));

        Kpis kpis = new Kpis(totalOuvrages, totalExemplaires, exemplairesDisponibles,
                tauxDisponibilite, empruntsEnCours, empruntsEnRetard, reservationsActives,
                adherentRepository.count());

        // Réservations en attente de retrait (disponibles, non expirées)
        List<ReservationPrets> reservationsPrets = jdbc.sql("""
                SELECT r.id_reservation AS id, o.titre AS titre_ouvrage,
                       CONCAT(a.nom, ' ', a.prenom) AS adherent_nom,
                       e.code_barres, r.date_expiration,
                       TIMESTAMPDIFF(HOUR, NOW(), r.date_expiration) AS heures_restantes
                FROM reserver r
                JOIN ouvrage o ON o.id_ouvrage = r.id_ouvrage
                JOIN adherent a ON a.id_adherent = r.id_adherent
                JOIN exemplaire e ON e.id_exemplaire = r.id_exemplaire_attribue
                WHERE r.statut_reservation = 'DISPONIBLE'
                  AND r.date_expiration > NOW()
                ORDER BY r.date_expiration
                LIMIT 10
                """)
                .query((rs, i) -> new ReservationPrets(
                        rs.getInt("id"),
                        rs.getString("code_certificat"),
                        rs.getString("titre_ouvrage"),
                        rs.getString("adherent_nom"),
                        rs.getString("code_barres"),
                        rs.getInt("heures_restantes"),
                        rs.getObject("date_expiration", LocalDateTime.class)
                ))
                .list();

        // Emprunts en retard
        List<OverdueLoan> overdueLoans = jdbc.sql("""
                SELECT e.id_emprunt AS id, e.id_adherent, a.nom, a.prenom, a.numero_inscription,
                       o.titre AS titre_ouvrage, ex.code_barres,
                       e.date_retour_prevue,
                       DATEDIFF(NOW(), e.date_retour_prevue) AS jours_retard
                FROM emprunter e
                JOIN adherent a ON a.id_adherent = e.id_adherent
                JOIN exemplaire ex ON ex.id_exemplaire = e.id_exemplaire
                JOIN ouvrage o ON o.id_ouvrage = ex.id_ouvrage
                WHERE e.statut_emprunt = 'EN_COURS'
                  AND e.date_retour_prevue < NOW()
                ORDER BY e.date_retour_prevue
                LIMIT 10
                """)
                .query((rs, i) -> new OverdueLoan(
                        rs.getInt("id"),
                        rs.getInt("id_adherent"),
                        rs.getString("nom") + " " + rs.getString("prenom"),
                        rs.getString("numero_inscription"),
                        rs.getString("titre_ouvrage"),
                        rs.getString("code_barres"),
                        rs.getObject("date_retour_prevue", LocalDateTime.class),
                        rs.getLong("jours_retard")
                ))
                .list();

        // Activités récentes (derniers 20 événements)
        List<Activite> activites = jdbc.sql("""
                (SELECT e.id_emprunt AS id, 'EMPRUNT' AS type,
                        CONCAT('Emprunt de ', o.titre) AS titre,
                        CONCAT(a.nom, ' ', a.prenom, ' - ', ex.code_barres) AS detail,
                        DATE_FORMAT(e.date_emprunt, '%H:%i') AS heure
                 FROM emprunter e
                 JOIN exemplaire ex ON ex.id_exemplaire = e.id_exemplaire
                 JOIN ouvrage o ON o.id_ouvrage = ex.id_ouvrage
                 JOIN adherent a ON a.id_adherent = e.id_adherent
                 ORDER BY e.date_emprunt DESC LIMIT 10)
                UNION ALL
                (SELECT e.id_emprunt AS id, 'RETOUR' AS type,
                        CONCAT('Retour de ', o.titre) AS titre,
                        CONCAT(a.nom, ' ', a.prenom, ' - ', ex.code_barres) AS detail,
                        DATE_FORMAT(e.date_retour_effective, '%H:%i') AS heure
                 FROM emprunter e
                 JOIN exemplaire ex ON ex.id_exemplaire = e.id_exemplaire
                 JOIN ouvrage o ON o.id_ouvrage = ex.id_ouvrage
                 JOIN adherent a ON a.id_adherent = e.id_adherent
                 WHERE e.statut_emprunt = 'RETOURNE'
                 ORDER BY e.date_retour_effective DESC LIMIT 10)
                ORDER BY heure DESC LIMIT 20
                """)
                .query((rs, i) -> new Activite(
                        rs.getInt("id"),
                        rs.getString("type"),
                        rs.getString("titre"),
                        rs.getString("detail"),
                        rs.getString("heure")
                ))
                .list();

        // Série sur 7 jours
        List<SerieSemaine> serieSemaine = jdbc.sql("""
                SELECT d.jour, COALESCE(e.emprunts, 0) AS emprunts, COALESCE(r.retours, 0) AS retours FROM (
                    SELECT DATE_SUB(CURDATE(), INTERVAL (6 - seq) DAY) AS jour
                    FROM (
                        SELECT 0 AS seq UNION SELECT 1 UNION SELECT 2 UNION SELECT 3
                        UNION SELECT 4 UNION SELECT 5 UNION SELECT 6
                    ) s
                ) d
                LEFT JOIN (
                    SELECT DATE(date_emprunt) AS jour, COUNT(*) AS emprunts
                    FROM emprunter
                    WHERE date_emprunt >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
                    GROUP BY DATE(date_emprunt)
                ) e ON e.jour = d.jour
                LEFT JOIN (
                    SELECT DATE(date_retour_effective) AS jour, COUNT(*) AS retours
                    FROM emprunter
                    WHERE date_retour_effective >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
                    GROUP BY DATE(date_retour_effective)
                ) r ON r.jour = d.jour
                ORDER BY d.jour
                """)
                .query((rs, i) -> new SerieSemaine(
                        rs.getString("jour"),
                        rs.getLong("emprunts"),
                        rs.getLong("retours")
                ))
                .list();

        return new DashboardData(kpis, reservationsPrets, overdueLoans, activites, serieSemaine);
    }

    // ==================== STATISTIQUES ====================

    public record StatistiquesData(
            long totalExemplaires,
            RepartitionExemplaires repartitionExemplaires,
            List<TopOuvrage> topOuvrages,
            List<ParCategorie> parCategorie,
            List<SerieEmprunt> serieEmprunts
    ) {}

    public record RepartitionExemplaires(
            long disponible,
            long emprunte,
            long reserve,
            long indisponible
    ) {}

    public record TopOuvrage(
            Integer id,
            String titre,
            long prets
    ) {}

    public record ParCategorie(
            Integer id,
            String nomCategorie,
            long prets,
            long retards,
            String tauxRetard,
            boolean enAlerte
    ) {}

    public record SerieEmprunt(
            LocalDate jour,
            long emprunts,
            long retours
    ) {}

    @GetMapping("/statistiques")
    public StatistiquesData statistiques() {
        long totalExemplaires = exemplaireRepository.count();
        long disponibles = exemplaireRepository.countByStatutExemplaire(com.example.demo.entity.StatutExemplaire.DISPONIBLE);
        long empruntes = exemplaireRepository.countByStatutExemplaire(com.example.demo.entity.StatutExemplaire.EMPRUNTE);
        long reserves = exemplaireRepository.countByStatutExemplaire(com.example.demo.entity.StatutExemplaire.RESERVE);
        long indisponibles = exemplaireRepository.countByStatutExemplaireIn(
                List.of(com.example.demo.entity.StatutExemplaire.PERDU, com.example.demo.entity.StatutExemplaire.RETIRE));

        RepartitionExemplaires repartition = new RepartitionExemplaires(disponibles, empruntes, reserves, indisponibles);

        // Top 10 ouvrages les plus empruntés
        List<TopOuvrage> topOuvrages = jdbc.sql("""
                SELECT o.id_ouvrage AS id, o.titre, COUNT(e.id_emprunt) AS prets
                FROM ouvrage o
                LEFT JOIN exemplaire ex ON ex.id_ouvrage = o.id_ouvrage
                LEFT JOIN emprunter e ON e.id_exemplaire = ex.id_exemplaire
                GROUP BY o.id_ouvrage, o.titre
                ORDER BY prets DESC
                LIMIT 10
                """)
                .query((rs, i) -> new TopOuvrage(
                        rs.getInt("id"),
                        rs.getString("titre"),
                        rs.getLong("prets")
                ))
                .list();

        // Par catégorie d'adhérents
        List<ParCategorie> parCategorie = jdbc.sql("""
                SELECT c.id_categorie AS id, c.nom_categorie,
                       COUNT(DISTINCT a.id_adherent) AS nb_adherents,
                       COUNT(e.id_emprunt) AS prets,
                       SUM(CASE WHEN e.statut_emprunt = 'EN_COURS' AND e.date_retour_prevue < NOW() THEN 1 ELSE 0 END) AS retards
                FROM categorie_profil c
                LEFT JOIN adherent a ON a.id_categorie = c.id_categorie
                LEFT JOIN emprunter e ON e.id_adherent = a.id_adherent
                WHERE c.statut_categorie = 'ACTIVE'
                GROUP BY c.id_categorie, c.nom_categorie
                """)
                .query((rs, i) -> {
                    long prets = rs.getLong("prets");
                    long retards = rs.getLong("retards");
                    String tauxRetard = prets > 0 ? String.format("%.1f%%", (double) retards / prets * 100) : "0%";
                    boolean enAlerte = prets > 0 && (double) retards / prets > 0.2;
                    return new ParCategorie(
                            rs.getInt("id"),
                            rs.getString("nom_categorie"),
                            prets,
                            retards,
                            tauxRetard,
                            enAlerte
                    );
                })
                .list();

        List<SerieEmprunt> serieEmprunts = jdbc.sql("""
                WITH RECURSIVE jours AS (
                    SELECT DATE_SUB(CURDATE(), INTERVAL 364 DAY) AS jour
                    UNION ALL
                    SELECT DATE_ADD(jour, INTERVAL 1 DAY) FROM jours WHERE jour < CURDATE()
                )
                SELECT j.jour,
                       COALESCE(e.emprunts, 0) AS emprunts,
                       COALESCE(r.retours, 0) AS retours
                FROM jours j
                LEFT JOIN (
                    SELECT DATE(date_emprunt) AS jour, COUNT(*) AS emprunts
                    FROM emprunter
                    WHERE date_emprunt >= DATE_SUB(CURDATE(), INTERVAL 364 DAY)
                    GROUP BY DATE(date_emprunt)
                ) e ON e.jour = j.jour
                LEFT JOIN (
                    SELECT DATE(date_retour_effective) AS jour, COUNT(*) AS retours
                    FROM emprunter
                    WHERE date_retour_effective >= DATE_SUB(CURDATE(), INTERVAL 364 DAY)
                    GROUP BY DATE(date_retour_effective)
                ) r ON r.jour = j.jour
                ORDER BY j.jour
                """)
                .query((rs, i) -> new SerieEmprunt(
                        rs.getObject("jour", LocalDate.class),
                        rs.getLong("emprunts"),
                        rs.getLong("retours")
                ))
                .list();

        return new StatistiquesData(totalExemplaires, repartition, topOuvrages, parCategorie, serieEmprunts);
    }

    // ==================== PORTAIL ADHERENT ====================

    public record PortailAdherentData(
            AdherentPortail adherent,
            List<AdherentEmpruntResume> mesEmprunts,
            List<AdherentReservationResume> mesReservations,
            PortailStatistiques statistiques
    ) {}

    public record PortailStatistiques(
            Integer empruntsTotal,
            Integer empruntsRetournes,
            Integer empruntsEnCours,
            Integer empruntsEnRetard,
            Integer reservationsActives,
            Integer reservationsPretes,
            Integer reservationsExpirees,
            Integer reservationsAnnulees
    ) {}

    public record AdherentPortail(
            Integer id,
            Integer idCategorie,
            String nom,
            String prenom,
            String numero,
            String numeroInscription,
            String email,
            String telephone,
            String adresse,
            LocalDate dateInscription,
            String statutAdherent,
            String categorieNom,
            Short quotaEmprunt,
            Short dureeEmpruntJours,
            Integer nbEmpruntsActifs,
            Integer nbRetards,
            Boolean quotaAtteint,
            Boolean estBloque,
            String motifBlocage
    ) {}

    public record AdherentEmpruntResume(
            Integer id,
            String codeCertificat,
            String titreOuvrage,
            String codeBarres,
            LocalDateTime dateRetourPrevue,
            Boolean estEnRetard,
            Integer joursRetard,
            Integer nombreRenouvellements
    ) {}

    public record AdherentReservationResume(
            Integer id,
            String codeCertificat,
            Integer idOuvrage,
            String titreOuvrage,
            String statutReservation,
            String codeBarresAttribue,
            LocalDateTime dateExpiration,
            Integer heuresRestantes,
            Integer rangFifo
    ) {}

    @GetMapping("/portail")
    public PortailAdherentData portail(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof Utilisateur utilisateur)
                || utilisateur.getAdherent() == null) {
            throw new IllegalArgumentException("Aucun profil adhérent associé à ce compte");
        }
        Integer adherentId = utilisateur.getAdherent().getId();
        // Adhérent
        AdherentPortail adherent = jdbc.sql("""
                SELECT a.id_adherent, a.id_categorie, a.nom, a.prenom, a.numero_inscription,
                       a.email, a.telephone, a.adresse, a.date_inscription,
                       a.statut_adherent, c.nom_categorie, c.quota_emprunt, c.duree_emprunt_jours
                FROM adherent a
                JOIN categorie_profil c ON c.id_categorie = a.id_categorie
                WHERE a.id_adherent = ?
                """)
                .param(adherentId)
                .query((rs, i) -> {
                    Integer id = rs.getInt("id_adherent");
                    long actifs = empruntRepository.countByAdherentIdAndStatutEmprunt(id, StatutEmprunt.EN_COURS);
                    long retards = jdbc.sql("""
                            SELECT COUNT(*) FROM emprunter
                            WHERE id_adherent = ? AND statut_emprunt = 'EN_COURS' AND date_retour_prevue < NOW()
                            """)
                            .param(id)
                            .query(Long.class)
                            .single();
                    Short quota = rs.getShort("quota_emprunt");
                    return new AdherentPortail(
                            id,
                            rs.getInt("id_categorie"),
                            rs.getString("nom"),
                            rs.getString("prenom"),
                            rs.getString("numero_inscription"),
                            rs.getString("numero_inscription"),
                            rs.getString("email"),
                            rs.getString("telephone"),
                            rs.getString("adresse"),
                            rs.getObject("date_inscription", LocalDate.class),
                            rs.getString("statut_adherent"),
                            rs.getString("nom_categorie"),
                            quota,
                            rs.getShort("duree_emprunt_jours"),
                            (int) actifs,
                            (int) retards,
                            actifs >= quota,
                            rs.getString("statut_adherent").equals("SUSPENDU") || actifs >= quota || retards > 0,
                            retards > 0 ? "Emprunt(s) en retard : compte bloqué jusqu'au retour" :
                                    (actifs >= quota ? "Quota d'emprunts atteint" : null)
                    );
                })
                .optional()
                .orElseThrow(() -> new IllegalArgumentException("Adhérent introuvable"));

        // Emprunts en cours
        List<AdherentEmpruntResume> mesEmprunts = jdbc.sql("""
                SELECT e.id_emprunt AS id, e.code_certificat, o.titre AS titre_ouvrage, ex.code_barres,
                       e.date_retour_prevue, e.nombre_renouvellements,
                       CASE WHEN e.date_retour_prevue < NOW() THEN 1 ELSE 0 END AS est_en_retard,
                       DATEDIFF(NOW(), e.date_retour_prevue) AS jours_retard
                FROM emprunter e
                JOIN exemplaire ex ON ex.id_exemplaire = e.id_exemplaire
                JOIN ouvrage o ON o.id_ouvrage = ex.id_ouvrage
                WHERE e.id_adherent = ? AND e.statut_emprunt = 'EN_COURS'
                ORDER BY e.date_retour_prevue
                """)
                .param(adherentId)
                .query((rs, i) -> new AdherentEmpruntResume(
                        rs.getInt("id"),
                        rs.getString("code_certificat"),
                        rs.getString("titre_ouvrage"),
                        rs.getString("code_barres"),
                        rs.getObject("date_retour_prevue", LocalDateTime.class),
                        rs.getBoolean("est_en_retard"),
                        rs.getInt("jours_retard"),
                        rs.getInt("nombre_renouvellements")
                ))
                .list();

        // Réservations
        List<AdherentReservationResume> mesReservations = jdbc.sql("""
                SELECT r.id_reservation AS id, r.code_certificat, r.id_ouvrage, o.titre AS titre_ouvrage,
                       r.statut_reservation, e.code_barres AS code_barres_attribue,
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
                LEFT JOIN exemplaire e ON e.id_exemplaire = r.id_exemplaire_attribue
                WHERE r.id_adherent = ?
                ORDER BY r.date_reservation DESC
                """)
                .param(adherentId)
                .query((rs, i) -> new AdherentReservationResume(
                        rs.getInt("id"),
                        rs.getString("code_certificat"),
                        rs.getInt("id_ouvrage"),
                        rs.getString("titre_ouvrage"),
                        rs.getString("statut_reservation"),
                        rs.getString("code_barres_attribue"),
                        rs.getObject("date_expiration", LocalDateTime.class),
                        rs.getObject("heures_restantes", Integer.class),
                        rs.getObject("rang_fifo", Integer.class)
                ))
                .list();

        Integer empruntsRetournes = jdbc.sql("""
                SELECT COUNT(*) FROM emprunter
                WHERE id_adherent = ? AND statut_emprunt = 'RETOURNE'
                """)
                .param(adherentId)
                .query(Integer.class)
                .single();
        Integer empruntsTotal = empruntsRetournes + mesEmprunts.size();
        Integer reservationsPretes = (int) mesReservations.stream()
                .filter(r -> "DISPONIBLE".equals(r.statutReservation()))
                .count();
        Integer reservationsActives = (int) mesReservations.stream()
                .filter(r -> "EN_ATTENTE".equals(r.statutReservation()) || "DISPONIBLE".equals(r.statutReservation()))
                .count();
        Integer reservationsExpirees = (int) mesReservations.stream()
                .filter(r -> "EXPIREE".equals(r.statutReservation()))
                .count();
        Integer reservationsAnnulees = (int) mesReservations.stream()
                .filter(r -> "ANNULEE".equals(r.statutReservation()))
                .count();

        PortailStatistiques statistiques = new PortailStatistiques(
                empruntsTotal,
                empruntsRetournes,
                mesEmprunts.size(),
                (int) mesEmprunts.stream().filter(AdherentEmpruntResume::estEnRetard).count(),
                reservationsActives,
                reservationsPretes,
                reservationsExpirees,
                reservationsAnnulees
        );

        return new PortailAdherentData(adherent, mesEmprunts, mesReservations, statistiques);
    }
}
