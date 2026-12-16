package com.example.demo.web;

import com.example.demo.entity.EtatExemplaire;
import com.example.demo.entity.Exemplaire;
import com.example.demo.entity.StatutExemplaire;
import com.example.demo.repository.ExemplaireRepository;
import com.example.demo.repository.OuvrageRepository;
import com.example.demo.service.RegleMetierException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/exemplaires")
@RequiredArgsConstructor
public class ExemplaireController {

    private final ExemplaireRepository exemplaireRepository;
    private final OuvrageRepository ouvrageRepository;
    private final JdbcClient jdbc;

    public record ExemplaireDTO(
            Integer id,
            Integer idOuvrage,
            String titreOuvrage,
            String codeBarres,
            EtatExemplaire etat,
            String rayon,
            LocalDate dateAcquisition,
            BigDecimal prixAcquisition,
            StatutExemplaire statutExemplaire,
            LocalDateTime dateRetourPrevue
    ) {}

    public record CreateExemplaireRequest(
            @NotNull @Positive Integer idOuvrage,
            @NotBlank String codeBarres,
            @NotNull EtatExemplaire etat,
            String rayon,
            LocalDate dateAcquisition,
            BigDecimal prixAcquisition
    ) {}

    public record UpdateExemplaireRequest(
            Integer idOuvrage,
            String codeBarres,
            EtatExemplaire etat,
            String rayon,
            LocalDate dateAcquisition,
            BigDecimal prixAcquisition,
            StatutExemplaire statutExemplaire
    ) {}

    @GetMapping
    public List<ExemplaireDTO> lister(
            @RequestParam(required = false) Integer idOuvrage,
            @RequestParam(required = false) StatutExemplaire statut,
            @RequestParam(required = false) EtatExemplaire etat,
            @RequestParam(required = false) String codeBarres
    ) {
        StringBuilder sql = new StringBuilder("""
                SELECT e.id_exemplaire, e.id_ouvrage, o.titre AS titre_ouvrage,
                       e.code_barres, e.etat, e.rayon, e.date_acquisition,
                       e.prix_acquisition, e.statut_exemplaire,
                       emp.date_retour_prevue AS date_retour_prevue
                FROM exemplaire e
                JOIN ouvrage o ON o.id_ouvrage = e.id_ouvrage
                LEFT JOIN emprunter emp ON emp.id_exemplaire = e.id_exemplaire
                    AND emp.statut_emprunt = 'EN_COURS'
                WHERE 1=1
                """);

        if (idOuvrage != null) {
            sql.append(" AND e.id_ouvrage = ").append(idOuvrage);
        }
        if (statut != null) {
            sql.append(" AND e.statut_exemplaire = '").append(statut.name()).append("'");
        }
        if (etat != null) {
            sql.append(" AND e.etat = '").append(etat.name()).append("'");
        }
        if (codeBarres != null) {
            sql.append(" AND e.code_barres LIKE '%").append(codeBarres.replace("'", "''")).append("%'");
        }

        sql.append(" ORDER BY e.code_barres");

        return jdbc.sql(sql.toString())
                .query((rs, i) -> new ExemplaireDTO(
                        rs.getInt("id_exemplaire"),
                        rs.getInt("id_ouvrage"),
                        rs.getString("titre_ouvrage"),
                        rs.getString("code_barres"),
                        EtatExemplaire.valueOf(rs.getString("etat")),
                        rs.getString("rayon"),
                        rs.getObject("date_acquisition", LocalDate.class),
                        rs.getBigDecimal("prix_acquisition"),
                        StatutExemplaire.valueOf(rs.getString("statut_exemplaire")),
                        rs.getObject("date_retour_prevue", LocalDateTime.class)
                ))
                .list();
    }

    @GetMapping("/{id}")
    public ExemplaireDTO obtenir(@PathVariable Integer id) {
        return jdbc.sql("""
                SELECT e.id_exemplaire, e.id_ouvrage, o.titre AS titre_ouvrage,
                       e.code_barres, e.etat, e.rayon, e.date_acquisition,
                       e.prix_acquisition, e.statut_exemplaire,
                       emp.date_retour_prevue AS date_retour_prevue
                FROM exemplaire e
                JOIN ouvrage o ON o.id_ouvrage = e.id_ouvrage
                LEFT JOIN emprunter emp ON emp.id_exemplaire = e.id_exemplaire
                    AND emp.statut_emprunt = 'EN_COURS'
                WHERE e.id_exemplaire = ?
                """)
                .param(id)
                .query((rs, i) -> new ExemplaireDTO(
                        rs.getInt("id_exemplaire"),
                        rs.getInt("id_ouvrage"),
                        rs.getString("titre_ouvrage"),
                        rs.getString("code_barres"),
                        EtatExemplaire.valueOf(rs.getString("etat")),
                        rs.getString("rayon"),
                        rs.getObject("date_acquisition", LocalDate.class),
                        rs.getBigDecimal("prix_acquisition"),
                        StatutExemplaire.valueOf(rs.getString("statut_exemplaire")),
                        rs.getObject("date_retour_prevue", LocalDateTime.class)
                ))
                .optional()
                .orElseThrow(() -> new IllegalArgumentException("Exemplaire introuvable"));
    }

    @GetMapping("/ouvrage/{ouvrageId}")
    public List<ExemplaireDTO> parOuvrage(@PathVariable Integer ouvrageId) {
        return lister(ouvrageId, null, null, null);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ExemplaireDTO creer(@Valid @RequestBody CreateExemplaireRequest request) {
        if (!ouvrageRepository.existsById(request.idOuvrage())) {
            throw new IllegalArgumentException("Ouvrage introuvable");
        }
        if (exemplaireRepository.existsByCodeBarres(request.codeBarres())) {
            throw codeBarresUtilise();
        }

        Exemplaire exemplaire = new Exemplaire();
        exemplaire.setOuvrage(ouvrageRepository.getReferenceById(request.idOuvrage()));
        exemplaire.setCodeBarres(request.codeBarres());
        exemplaire.setEtat(request.etat());
        exemplaire.setRayon(request.rayon());
        exemplaire.setDateAcquisition(
                request.dateAcquisition() != null ? request.dateAcquisition() : LocalDate.now()
        );
        exemplaire.setPrixAcquisition(request.prixAcquisition());
        exemplaire.setStatutExemplaire(StatutExemplaire.DISPONIBLE);

        Exemplaire saved = saveUniqueCode(exemplaire);
        return obtenir(saved.getId());
    }

    @PutMapping("/{id}")
    @Transactional
    public ExemplaireDTO modifier(@PathVariable Integer id, @Valid @RequestBody UpdateExemplaireRequest request) {
        Exemplaire exemplaire = exemplaireRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Exemplaire introuvable"));

        if (request.idOuvrage() != null && !request.idOuvrage().equals(exemplaire.getOuvrage().getId())) {
            if (!ouvrageRepository.existsById(request.idOuvrage())) {
                throw new IllegalArgumentException("Ouvrage introuvable");
            }
            exemplaire.setOuvrage(ouvrageRepository.getReferenceById(request.idOuvrage()));
        }
        if (request.codeBarres() != null && !request.codeBarres().equals(exemplaire.getCodeBarres())) {
            if (exemplaireRepository.existsByCodeBarres(request.codeBarres())) {
                throw codeBarresUtilise();
            }
            exemplaire.setCodeBarres(request.codeBarres());
        }
        if (request.etat() != null) exemplaire.setEtat(request.etat());
        if (request.rayon() != null) exemplaire.setRayon(request.rayon());
        if (request.dateAcquisition() != null) exemplaire.setDateAcquisition(request.dateAcquisition());
        if (request.prixAcquisition() != null) exemplaire.setPrixAcquisition(request.prixAcquisition());
        if (request.statutExemplaire() != null) exemplaire.setStatutExemplaire(request.statutExemplaire());

        Exemplaire saved = saveUniqueCode(exemplaire);
        return obtenir(saved.getId());
    }

    @PatchMapping("/{id}")
    public ExemplaireDTO patcher(@PathVariable Integer id, @RequestBody UpdateExemplaireRequest request) {
        return modifier(id, request);
    }

    private static RegleMetierException codeBarresUtilise() {
        return new RegleMetierException(HttpStatus.CONFLICT,
                "Ce code-barres est d\u00e9j\u00e0 utilis\u00e9 par un autre exemplaire.");
    }

    private Exemplaire saveUniqueCode(Exemplaire exemplaire) {
        try {
            return exemplaireRepository.saveAndFlush(exemplaire);
        } catch (DataIntegrityViolationException exception) {
            if (violationCodeBarres(exception)) throw codeBarresUtilise();
            throw exception;
        }
    }

    private static boolean violationCodeBarres(Throwable exception) {
        for (Throwable cause = exception; cause != null; cause = cause.getCause()) {
            String message = cause.getMessage();
            if (message != null && message.toLowerCase().contains("code_barres")) return true;
        }
        return false;
    }
}
