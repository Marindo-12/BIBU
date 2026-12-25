package com.example.demo.web;

import com.example.demo.entity.Auteur;
import com.example.demo.entity.Ecrire;
import com.example.demo.entity.EcrireId;
import com.example.demo.entity.Ouvrage;
import com.example.demo.entity.RoleAuteur;
import com.example.demo.repository.AuteurRepository;
import com.example.demo.repository.EcrireRepository;
import com.example.demo.repository.OuvrageRepository;
import com.example.demo.service.ImportOuvrageService;
import com.example.demo.service.ImportOuvrageService.ImportOuvragesRequest;
import com.example.demo.service.ImportOuvrageService.RapportImportation;
import com.example.demo.service.RegleMetierException;
import com.example.demo.service.ExternalBookSearchService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/ouvrages")
@RequiredArgsConstructor
public class CatalogueController {
    private final JdbcClient jdbc;
    private final OuvrageRepository ouvrageRepository;
    private final AuteurRepository auteurRepository;
    private final EcrireRepository ecrireRepository;
    private final ImportOuvrageService importOuvrageService;
    private final ExternalBookSearchService externalBookSearchService;

    public record AuteurLink(Integer idAuteur, String nomComplet, int ordre, String role) {}

    public record OuvrageDTO(
            Integer id,
            String isbn,
            String titre,
            String sousTitre,
            String edition,
            Integer anneePublication,
            String langue,
            String editeur,
            String resume,
            String domaine,
            String classification,
            String couvertureUrl,
            Short dureeEmpruntJours,
            int total,
            int disponibles,
            double tauxDisponibilite,
            List<String> codesDisponibles,
            List<AuteurLink> auteurs,
            String auteursLabel,
            int nbReservationsActives,
            int nbEmprunts
    ) {}

    public record OuvrageDetailDTO(
            Integer id,
            String isbn,
            String titre,
            String sousTitre,
            String edition,
            Integer anneePublication,
            String langue,
            String editeur,
            String resume,
            String domaine,
            String classification,
            String couvertureUrl,
            Short dureeEmpruntJours,
            int total,
            int disponibles,
            double tauxDisponibilite,
            List<String> codesDisponibles,
            List<AuteurLink> auteurs,
            String auteursLabel,
            int nbReservationsActives,
            List<ExemplaireController.ExemplaireDTO> exemplaires
    ) {}

    public record CreateOuvrageRequest(
            String isbn,
            @NotBlank @Size(max = 200) String titre,
            @Size(max = 200) String sousTitre,
            @Size(max = 50) String edition,
            Short anneePublication,
            @Size(max = 30) String langue,
            @Size(max = 100) String editeur,
            @Size(max = 2000) String resume,
            @Size(max = 100) String domaine,
            @Size(max = 30) String classification,
            Integer idAuteur,
            String couvertureUrl,
            @Min(1) @Max(30) Short dureeEmpruntJours
    ) {}

    public record UpdateOuvrageRequest(
            String isbn,
            String titre,
            String sousTitre,
            String edition,
            Short anneePublication,
            String langue,
            String editeur,
            String resume,
            String domaine,
            String classification,
            String couvertureUrl,
            @Min(1) @Max(30) Short dureeEmpruntJours
    ) {}

    @GetMapping("/import-externe")
    public List<ExternalBookSearchService.ExternalBook> rechercherImportExterne(
            @RequestParam String query,
            @RequestParam(defaultValue = "10") int limit
    ) {
        try {
            return externalBookSearchService.search(query, limit);
        } catch (Exception exception) {
            throw new RegleMetierException(
                    HttpStatus.BAD_GATEWAY,
                    "Impossible d’interroger Open Library : " + exception.getMessage()
            );
        }
    }

    @PostMapping("/import")
    @ResponseStatus(HttpStatus.CREATED)
    public RapportImportation importer(@RequestBody ImportOuvragesRequest request) {
        try {
            return importOuvrageService.importer(request);
        } catch (org.springframework.dao.DataIntegrityViolationException exception) {
            throw new RegleMetierException(
                    HttpStatus.CONFLICT,
                    "Import annulé : une donnée unique ou une relation a changé pendant l'importation. "
                            + "Vérifiez les ISBN et codes-barres puis réessayez."
            );
        }
    }

    @GetMapping
    public List<OuvrageDTO> lister() {
        return jdbc.sql("""
                SELECT o.id_ouvrage, o.isbn, o.titre, o.sous_titre, o.edition,
                       o.annee_publication, o.langue, o.editeur, o.resume, o.domaine,
                       o.classification, o.couverture_url, o.duree_emprunt_jours,
                       COUNT(e.id_exemplaire) AS total,
                       COALESCE(SUM(e.statut_exemplaire = 'DISPONIBLE' AND e.etat <> 'DETERIORE'), 0) AS disponibles,
                       GROUP_CONCAT(CASE
                           WHEN e.statut_exemplaire = 'DISPONIBLE' AND e.etat <> 'DETERIORE'
                           THEN e.code_barres END ORDER BY e.code_barres) AS codes_disponibles,
                       (SELECT COUNT(*) FROM reserver r
                        WHERE r.id_ouvrage = o.id_ouvrage
                          AND r.statut_reservation IN ('EN_ATTENTE','DISPONIBLE')) AS reservations_actives,
                       (SELECT COUNT(*) FROM emprunter emp
                        JOIN exemplaire ee ON ee.id_exemplaire = emp.id_exemplaire
                        WHERE ee.id_ouvrage = o.id_ouvrage) AS nb_emprunts
                FROM ouvrage o
                LEFT JOIN exemplaire e ON e.id_ouvrage = o.id_ouvrage
                GROUP BY o.id_ouvrage, o.isbn, o.titre, o.sous_titre, o.edition,
                         o.annee_publication, o.langue, o.editeur, o.resume, o.domaine,
                         o.classification, o.couverture_url, o.duree_emprunt_jours
                ORDER BY o.titre
                """)
                .query((rs, i) -> {
                    int total = rs.getInt("total");
                    int disponibles = rs.getInt("disponibles");
                    List<AuteurLink> auteurs = auteursPour(rs.getInt("id_ouvrage"));
                    String codes = rs.getString("codes_disponibles");
                    return new OuvrageDTO(
                            rs.getInt("id_ouvrage"),
                            rs.getString("isbn"),
                            rs.getString("titre"),
                            rs.getString("sous_titre"),
                            rs.getString("edition"),
                            rs.getObject("annee_publication", Integer.class),
                            rs.getString("langue"),
                            rs.getString("editeur"),
                            rs.getString("resume"),
                            rs.getString("domaine"),
                            rs.getString("classification"),
                            rs.getString("couverture_url"),
                            rs.getObject("duree_emprunt_jours", Short.class),
                            total,
                            disponibles,
                            total == 0 ? 0 : (double) disponibles / total * 100,
                            codes == null ? List.of() : List.of(codes.split(",")),
                            auteurs,
                            auteurs.stream().map(AuteurLink::nomComplet).reduce((a, b) -> a + ", " + b).orElse(""),
                            rs.getInt("reservations_actives"),
                            rs.getInt("nb_emprunts")
                    );
                })
                .list();
    }

    @GetMapping("/{id}")
    public OuvrageDetailDTO obtenir(@PathVariable Integer id) {
        OuvrageDTO ouvrage = lister().stream()
                .filter(item -> item.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Ouvrage introuvable"));
        List<ExemplaireController.ExemplaireDTO> exemplaires = jdbc.sql("""
                SELECT e.id_exemplaire, e.id_ouvrage, o.titre AS titre_ouvrage,
                       e.code_barres, e.etat, e.rayon, e.date_acquisition,
                       e.prix_acquisition, e.statut_exemplaire,
                       emp.date_retour_prevue
                FROM exemplaire e
                JOIN ouvrage o ON o.id_ouvrage = e.id_ouvrage
                LEFT JOIN emprunter emp ON emp.id_exemplaire = e.id_exemplaire
                    AND emp.statut_emprunt = 'EN_COURS'
                WHERE e.id_ouvrage = ?
                ORDER BY e.code_barres
                """)
                .param(id)
                .query((rs, i) -> new ExemplaireController.ExemplaireDTO(
                        rs.getInt("id_exemplaire"),
                        rs.getInt("id_ouvrage"),
                        rs.getString("titre_ouvrage"),
                        rs.getString("code_barres"),
                        com.example.demo.entity.EtatExemplaire.valueOf(rs.getString("etat")),
                        rs.getString("rayon"),
                        rs.getObject("date_acquisition", LocalDate.class),
                        rs.getBigDecimal("prix_acquisition"),
                        com.example.demo.entity.StatutExemplaire.valueOf(rs.getString("statut_exemplaire")),
                        rs.getObject("date_retour_prevue", LocalDateTime.class)
                ))
                .list();
        return new OuvrageDetailDTO(
                ouvrage.id(), ouvrage.isbn(), ouvrage.titre(), ouvrage.sousTitre(), ouvrage.edition(),
                ouvrage.anneePublication(), ouvrage.langue(), ouvrage.editeur(), ouvrage.resume(),
                ouvrage.domaine(), ouvrage.classification(), ouvrage.couvertureUrl(), ouvrage.dureeEmpruntJours(), ouvrage.total(),
                ouvrage.disponibles(), ouvrage.tauxDisponibilite(), ouvrage.codesDisponibles(),
                ouvrage.auteurs(), ouvrage.auteursLabel(), ouvrage.nbReservationsActives(), ouvrage.nbEmprunts(), exemplaires
        );
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public OuvrageDTO creer(@Valid @RequestBody CreateOuvrageRequest request) {
        Ouvrage ouvrage = new Ouvrage();
        appliquer(ouvrage, request.isbn(), request.titre(), request.sousTitre(), request.edition(),
                request.anneePublication(), request.langue(), request.editeur(), request.resume(),
                request.domaine(), request.classification());
        ouvrage.setCouvertureUrl(request.couvertureUrl());
        ouvrage.setDureeEmpruntJours(request.dureeEmpruntJours());
        Ouvrage saved = ouvrageRepository.save(ouvrage);
        if (request.idAuteur() != null) {
            Auteur auteur = auteurRepository.findById(request.idAuteur())
                    .orElseThrow(() -> new IllegalArgumentException("Auteur introuvable"));
            Ecrire lien = new Ecrire();
            lien.setId(new EcrireId(saved.getId(), auteur.getId()));
            lien.setOuvrage(saved);
            lien.setAuteur(auteur);
            lien.setOrdreAuteur((short) 1);
            lien.setRoleAuteur(RoleAuteur.AUTEUR);
            ecrireRepository.save(lien);
        }
        return lister().stream().filter(item -> item.id().equals(saved.getId())).findFirst().orElseThrow();
    }

    @PutMapping("/{id}")
    @Transactional
    public OuvrageDTO modifier(@PathVariable Integer id, @Valid @RequestBody UpdateOuvrageRequest request) {
        Ouvrage ouvrage = ouvrageRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Ouvrage introuvable"));
        appliquer(ouvrage, request.isbn(), request.titre(), request.sousTitre(), request.edition(),
                request.anneePublication(), request.langue(), request.editeur(), request.resume(),
                request.domaine(), request.classification());
        if (request.couvertureUrl() != null) ouvrage.setCouvertureUrl(request.couvertureUrl());
        ouvrage.setDureeEmpruntJours(request.dureeEmpruntJours());
        ouvrageRepository.save(ouvrage);
        return lister().stream().filter(item -> item.id().equals(id)).findFirst().orElseThrow();
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void supprimer(@PathVariable Integer id) {
        Ouvrage ouvrage = ouvrageRepository.findById(id)
                .orElseThrow(() -> new RegleMetierException(HttpStatus.NOT_FOUND, "Ouvrage introuvable."));

        long exemplaires = jdbc.sql("SELECT COUNT(*) FROM exemplaire WHERE id_ouvrage = ?")
                .param(id)
                .query(Long.class)
                .single();
        long reservations = jdbc.sql("SELECT COUNT(*) FROM reserver WHERE id_ouvrage = ?")
                .param(id)
                .query(Long.class)
                .single();
        if (exemplaires > 0 || reservations > 0) {
            throw new RegleMetierException(
                    HttpStatus.CONFLICT,
                    "Cet ouvrage ne peut pas être supprimé car il possède des exemplaires ou des réservations."
            );
        }

        jdbc.sql("DELETE FROM ecrire WHERE id_ouvrage = ?").param(id).update();
        ouvrageRepository.delete(ouvrage);
    }

    private List<AuteurLink> auteursPour(Integer ouvrageId) {
        return jdbc.sql("""
                SELECT a.id_auteur, a.nom_auteur, a.prenom_auteur, e.ordre_auteur, e.role_auteur
                FROM ecrire e JOIN auteur a ON a.id_auteur = e.id_auteur
                WHERE e.id_ouvrage = ?
                ORDER BY e.ordre_auteur
                """)
                .param(ouvrageId)
                .query((rs, i) -> new AuteurLink(
                        rs.getInt("id_auteur"),
                        ((rs.getString("prenom_auteur") == null ? "" : rs.getString("prenom_auteur") + " ")
                                + rs.getString("nom_auteur")).trim(),
                        rs.getInt("ordre_auteur"),
                        rs.getString("role_auteur")
                ))
                .list();
    }

    private void appliquer(Ouvrage ouvrage, String isbn, String titre, String sousTitre, String edition,
                           Short anneePublication, String langue, String editeur, String resume,
                           String domaine, String classification) {
        if (isbn != null) ouvrage.setIsbn(isbn);
        if (titre != null) ouvrage.setTitre(titre);
        if (sousTitre != null) ouvrage.setSousTitre(sousTitre);
        if (edition != null) ouvrage.setEdition(edition);
        if (anneePublication != null) ouvrage.setAnneePublication(anneePublication);
        if (langue != null) ouvrage.setLangue(langue);
        if (editeur != null) ouvrage.setEditeur(editeur);
        if (resume != null) ouvrage.setResume(resume);
        if (domaine != null) ouvrage.setDomaine(domaine);
        if (classification != null) ouvrage.setClassification(classification);
    }
}
