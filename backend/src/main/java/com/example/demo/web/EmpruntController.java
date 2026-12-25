package com.example.demo.web;

import com.example.demo.entity.StatutEmprunt;
import com.example.demo.service.EmpruntResultat;
import com.example.demo.service.EmpruntService;
import com.example.demo.service.CertificatePdfService;
import com.example.demo.repository.EmpruntRepository;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/emprunts")
@RequiredArgsConstructor
public class EmpruntController {

    public record DemandeEmprunt(@NotNull Integer idAdherent, @NotBlank String codeBarres) {}

    public record EmpruntDTO(
            Integer id,
            String codeCertificat,
            Integer idAdherent,
            String adherentNom,
            String numeroInscription,
            Integer idExemplaire,
            String codeBarres,
            Integer idOuvrage,
            String titreOuvrage,
            LocalDateTime dateEmprunt,
            LocalDateTime dateRetourPrevue,
            LocalDateTime dateRetourEffective,
            StatutEmprunt statut,
            Boolean estEnRetard,
            Integer joursRetard,
            Integer nombreRenouvellements,
            Integer maxRenouvellements,
            Short dureeEmpruntJours,
            Integer joursAvantRetour
    ) {}

    private final EmpruntService service;
    private final JdbcClient jdbc;
    private final EmpruntRepository empruntRepository;
    private final CertificatePdfService certificatePdfService;

    @GetMapping
    public List<EmpruntDTO> lister(
            @RequestParam(required = false) Integer idAdherent,
            @RequestParam(required = false) StatutEmprunt statut,
            @RequestParam(required = false) Boolean enRetard,
            @RequestParam(required = false) String codeCertificat
    ) {
        StringBuilder sql = new StringBuilder("""
                SELECT e.id_emprunt, e.code_certificat, e.id_adherent, a.nom, a.prenom, a.numero_inscription,
                       e.id_exemplaire, ex.code_barres, ex.id_ouvrage, o.titre,
                       e.date_emprunt, e.date_retour_prevue, e.date_retour_effective,
                       e.statut_emprunt, e.nombre_renouvellements, o.duree_emprunt_jours,
                       CASE WHEN e.date_retour_prevue < NOW() AND e.statut_emprunt = 'EN_COURS' THEN 1 ELSE 0 END AS est_en_retard,
                       CASE WHEN e.date_retour_prevue < NOW() AND e.statut_emprunt = 'EN_COURS'
                            THEN DATEDIFF(NOW(), e.date_retour_prevue) ELSE 0 END AS jours_retard,
                       CASE WHEN e.statut_emprunt = 'EN_COURS'
                            THEN GREATEST(DATEDIFF(e.date_retour_prevue, NOW()), 0) ELSE 0 END AS jours_avant_retour
                FROM emprunter e
                JOIN adherent a ON a.id_adherent = e.id_adherent
                JOIN exemplaire ex ON ex.id_exemplaire = e.id_exemplaire
                JOIN ouvrage o ON o.id_ouvrage = ex.id_ouvrage
                WHERE 1=1
                """);

        if (idAdherent != null) {
            sql.append(" AND e.id_adherent = ").append(idAdherent);
        }
        if (statut != null) {
            sql.append(" AND e.statut_emprunt = '").append(statut.name()).append("'");
        }
        if (Boolean.TRUE.equals(enRetard)) {
            sql.append(" AND e.statut_emprunt = 'EN_COURS' AND e.date_retour_prevue < NOW()");
        }
        if (codeCertificat != null && !codeCertificat.isBlank()) {
            sql.append(" AND e.code_certificat LIKE '%")
                    .append(codeCertificat.trim().toUpperCase().replace("'", "''"))
                    .append("%'");
        }

        sql.append(" ORDER BY e.date_emprunt DESC");

        return jdbc.sql(sql.toString())
                .query((rs, i) -> new EmpruntDTO(
                        rs.getInt("id_emprunt"),
                        rs.getString("code_certificat"),
                        rs.getInt("id_adherent"),
                        rs.getString("nom") + " " + rs.getString("prenom"),
                        rs.getString("numero_inscription"),
                        rs.getInt("id_exemplaire"),
                        rs.getString("code_barres"),
                        rs.getInt("id_ouvrage"),
                        rs.getString("titre"),
                        rs.getObject("date_emprunt", LocalDateTime.class),
                        rs.getObject("date_retour_prevue", LocalDateTime.class),
                        rs.getObject("date_retour_effective", LocalDateTime.class),
                        StatutEmprunt.valueOf(rs.getString("statut_emprunt")),
                        rs.getBoolean("est_en_retard"),
                        rs.getInt("jours_retard"),
                        rs.getInt("nombre_renouvellements"),
                        2,
                        rs.getObject("duree_emprunt_jours", Short.class),
                        rs.getInt("jours_avant_retour")
                ))
                .list();
    }

    @GetMapping("/{id}")
    public EmpruntDTO obtenir(@PathVariable Integer id) {
        return lister(null, null, null, null).stream()
                .filter(e -> e.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Emprunt introuvable"));
    }

    @GetMapping("/adherent/{adherentId}")
    public List<EmpruntDTO> parAdherent(@PathVariable Integer adherentId) {
        return lister(adherentId, null, null, null);
    }

    @GetMapping("/code/{code}")
    public EmpruntDTO rechercherParCode(@PathVariable String code,
                                        Authentication authentication) {
        com.example.demo.entity.Emprunt emprunt = empruntRepository.findByCodeCertificat(code.trim().toUpperCase())
                .orElseThrow(() -> new IllegalArgumentException("Certificat d'emprunt introuvable"));
        if (authentication != null && authentication.getPrincipal() instanceof com.example.demo.entity.Utilisateur utilisateur
                && utilisateur.getRole() == com.example.demo.entity.RoleUtilisateur.ADHERENT
                && (utilisateur.getAdherent() == null
                    || !utilisateur.getAdherent().getId().equals(emprunt.getAdherent().getId()))) {
            throw new IllegalArgumentException("Ce certificat appartient à un autre adhérent");
        }
        return obtenir(emprunt.getId());
    }

    @GetMapping("/{id}/certificat")
    public ResponseEntity<byte[]> certificat(@PathVariable Integer id,
                                              @RequestParam(defaultValue = "ADHERENT") String copie,
                                              Authentication authentication) {
        com.example.demo.entity.Emprunt emprunt = empruntRepository.findForUpdate(id)
                .orElseThrow(() -> new IllegalArgumentException("Emprunt introuvable"));
        if (authentication != null && authentication.getPrincipal() instanceof com.example.demo.entity.Utilisateur utilisateur
                && utilisateur.getRole() == com.example.demo.entity.RoleUtilisateur.ADHERENT
                && (utilisateur.getAdherent() == null
                    || !utilisateur.getAdherent().getId().equals(emprunt.getAdherent().getId()))) {
            throw new IllegalArgumentException("Ce certificat appartient à un autre adhérent");
        }
        String copieNormalisee = copie.trim().toUpperCase();
        if (!copieNormalisee.equals("ADHERENT") && !copieNormalisee.equals("BIBLIOTHECAIRE")) {
            throw new IllegalArgumentException("Copie de certificat invalide");
        }
        byte[] pdf = certificatePdfService.emprunt(emprunt, copieNormalisee);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDispositionFormData("attachment", "emprunt-" + emprunt.getCodeCertificat() + "-" + copieNormalisee + ".pdf");
        headers.setCacheControl("no-store");
        return ResponseEntity.ok().headers(headers).body(pdf);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public EmpruntResultat emprunter(@Valid @RequestBody DemandeEmprunt demande) {
        return service.emprunter(demande.idAdherent(), demande.codeBarres());
    }

    @PatchMapping("/{id}/prolonger")
    public EmpruntResultat prolonger(@PathVariable Integer id, Authentication authentication) {
        Integer idAdherentAutorise = null;
        if (authentication != null && authentication.getPrincipal() instanceof com.example.demo.entity.Utilisateur utilisateur
                && utilisateur.getAdherent() != null) {
            idAdherentAutorise = utilisateur.getAdherent().getId();
        }
        return service.prolonger(id, idAdherentAutorise);
    }

    public record DemandeRetour(@NotBlank String codeBarres) {}

    @PostMapping("/retour-code")
    public EmpruntResultat retournerParCodeBarres(@Valid @RequestBody DemandeRetour demande) {
        return service.retournerParCodeBarres(demande.codeBarres());
    }

    @PostMapping("/{id}/retour")
    public EmpruntResultat retourner(@PathVariable Integer id) {
        return service.retourner(id);
    }

    public record DemandePerte(@NotBlank String observation) {}

    @PostMapping("/{id}/perdu")
    public EmpruntResultat marquerPerdu(@PathVariable Integer id,
                                        @Valid @RequestBody DemandePerte demande) {
        return service.marquerPerdu(id, demande.observation());
    }
}