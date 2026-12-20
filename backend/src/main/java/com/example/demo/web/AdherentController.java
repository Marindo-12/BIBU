package com.example.demo.web;

import com.example.demo.entity.Adherent;
import com.example.demo.entity.CategorieProfil;
import com.example.demo.entity.RoleUtilisateur;
import com.example.demo.entity.StatutAdherent;
import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.AdherentRepository;
import com.example.demo.repository.CategorieProfilRepository;
import com.example.demo.repository.UtilisateurRepository;
import com.example.demo.security.PasswordPolicy;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Email;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/adherents")
@RequiredArgsConstructor
public class AdherentController {

    private final AdherentRepository adherentRepository;
    private final CategorieProfilRepository categorieRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcClient jdbc;
    private final PasswordPolicy passwordPolicy;

    public record AdherentDTO(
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
            StatutAdherent statutAdherent,
            String categorieNom,
            Short quotaEmprunt,
            Short dureeEmpruntJours,
            Integer nbEmpruntsActifs,
            Integer nbRetards,
            Boolean quotaAtteint,
            Boolean estBloque,
            String motifBlocage,
            List<AdherentEmpruntResume> empruntsEnCours
    ) {}

    public record AdherentEmpruntResume(
            Integer id,
            String titreOuvrage,
            String codeBarres,
            LocalDateTime dateRetourPrevue,
            Boolean estEnRetard,
            Integer joursRetard,
            Integer nombreRenouvellements
    ) {}

    public record CreateAdherentRequest(
            @NotNull Integer idCategorie,
            @NotBlank @Size(max = 50) String nom,
            @NotBlank @Size(max = 50) String prenom,
            @NotBlank @Size(max = 20) String numeroInscription,
            @NotBlank @Size(max = 100) String identifiant,
            @NotBlank @Size(min = 12, max = 72) String motDePasse,
            @NotBlank @Email @Size(max = 254) String email,
            @Size(max = 20) String telephone,
            @Size(max = 255) String adresse
    ) {}

    @GetMapping
    public List<AdherentDTO> lister() {
        return jdbc.sql("SELECT id_adherent FROM adherent ORDER BY nom, prenom")
                .query(Integer.class)
                .list()
                .stream()
                .map(this::obtenir)
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public AdherentDTO creer(@Valid @RequestBody CreateAdherentRequest request) {
        passwordPolicy.verifier(request.motDePasse());
        CategorieProfil categorie = categorieRepository.findById(request.idCategorie())
                .filter(item -> item.getStatutCategorie() == com.example.demo.entity.StatutCategorie.ACTIVE)
                .orElseThrow(() -> new IllegalArgumentException("Catégorie active introuvable"));
        if (adherentRepository.findByNumeroInscription(request.numeroInscription()).isPresent()) {
            throw new IllegalArgumentException("Numéro d'inscription déjà utilisé");
        }
        if (utilisateurRepository.findByIdentifiantIgnoreCaseOrEmailIgnoreCase(
                request.identifiant(), request.identifiant()).isPresent()) {
            throw new IllegalArgumentException("Identifiant déjà utilisé");
        }
        if (utilisateurRepository.findByIdentifiantIgnoreCaseOrEmailIgnoreCase(
                request.email(), request.email()).isPresent()) {
            throw new IllegalArgumentException("Adresse e-mail déjà utilisée");
        }

        Adherent adherent = new Adherent();
        adherent.setCategorie(categorie);
        adherent.setNom(request.nom());
        adherent.setPrenom(request.prenom());
        adherent.setNumeroInscription(request.numeroInscription());
        adherent.setEmail(request.email());
        adherent.setTelephone(request.telephone());
        adherent.setAdresse(request.adresse());
        adherent.setDateInscription(LocalDate.now());
        adherent.setStatutAdherent(StatutAdherent.ACTIF);
        Adherent savedAdherent = adherentRepository.save(adherent);

        Utilisateur utilisateur = new Utilisateur();
        utilisateur.setIdentifiant(request.identifiant());
        utilisateur.setEmail(request.email());
        utilisateur.setNom(request.nom());
        utilisateur.setPrenom(request.prenom());
        utilisateur.setMotDePasseHash(passwordEncoder.encode(request.motDePasse()));
        utilisateur.setRole(RoleUtilisateur.ADHERENT);
        utilisateur.setAdherent(savedAdherent);
        utilisateur.setActif(true);
        utilisateurRepository.save(utilisateur);
        return obtenir(savedAdherent.getId());
    }

    @GetMapping("/{id}")
    public AdherentDTO obtenir(@PathVariable Integer id) {
        return jdbc.sql("""
                SELECT a.id_adherent, a.id_categorie, a.nom, a.prenom, a.numero_inscription,
                       a.email, a.telephone, a.adresse, a.date_inscription,
                       a.statut_adherent, c.nom_categorie, c.quota_emprunt, c.duree_emprunt_jours
                FROM adherent a
                JOIN categorie_profil c ON c.id_categorie = a.id_categorie
                WHERE a.id_adherent = ?
                """)
                .param(id)
                .query((rs, i) -> {
                    Integer adherentId = rs.getInt("id_adherent");
                    List<AdherentEmpruntResume> emprunts = jdbc.sql("""
                            SELECT e.id_emprunt AS id, o.titre AS titre_ouvrage, ex.code_barres,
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
                            .query((rs2, j) -> new AdherentEmpruntResume(
                                    rs2.getInt("id"),
                                    rs2.getString("titre_ouvrage"),
                                    rs2.getString("code_barres"),
                                    rs2.getObject("date_retour_prevue", LocalDateTime.class),
                                    rs2.getBoolean("est_en_retard"),
                                    rs2.getInt("jours_retard"),
                                    rs2.getInt("nombre_renouvellements")
                            ))
                            .list();

                    long actifs = emprunts.size();
                    long retards = emprunts.stream().filter(AdherentEmpruntResume::estEnRetard).count();
                    Short quota = rs.getShort("quota_emprunt");

                    return new AdherentDTO(
                            adherentId,
                            rs.getInt("id_categorie"),
                            rs.getString("nom"),
                            rs.getString("prenom"),
                            rs.getString("numero_inscription"),
                            rs.getString("numero_inscription"),
                            rs.getString("email"),
                            rs.getString("telephone"),
                            rs.getString("adresse"),
                            rs.getObject("date_inscription", LocalDate.class),
                            StatutAdherent.valueOf(rs.getString("statut_adherent")),
                            rs.getString("nom_categorie"),
                            quota,
                            rs.getShort("duree_emprunt_jours"),
                            (int) actifs,
                            (int) retards,
                            actifs >= quota,
                            rs.getString("statut_adherent").equals("SUSPENDU") || actifs >= quota || retards > 0,
                            retards > 0 ? "Emprunt(s) en retard : compte bloqué jusqu'au retour" :
                                    (actifs >= quota ? "Quota d'emprunts atteint" : null),
                            emprunts
                    );
                })
                .optional()
                .orElseThrow(() -> new IllegalArgumentException("Adhérent introuvable"));
    }

    @PatchMapping("/{id}/statut")
    public AdherentDTO togglerStatut(@PathVariable Integer id) {
        Adherent adherent = adherentRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Adhérent introuvable"));

        StatutAdherent nouveauStatut = adherent.getStatutAdherent() == StatutAdherent.ACTIF
                ? StatutAdherent.SUSPENDU
                : StatutAdherent.ACTIF;

        adherent.setStatutAdherent(nouveauStatut);
        adherentRepository.save(adherent);

        return obtenir(id);
    }
}
