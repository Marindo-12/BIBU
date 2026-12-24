package com.example.demo.web;

import com.example.demo.entity.CategorieProfil;
import com.example.demo.entity.Parametre;
import com.example.demo.entity.StatutCategorie;
import com.example.demo.entity.TypeParametre;
import com.example.demo.entity.RoleUtilisateur;
import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.CategorieProfilRepository;
import com.example.demo.repository.ParametreRepository;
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
import org.springframework.web.bind.annotation.*;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {

    private final CategorieProfilRepository categorieRepository;
    private final ParametreRepository parametreRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcClient jdbc;
    private final PasswordPolicy passwordPolicy;

    // ==================== CATEGORIES ====================

    public record CategorieDTO(
            Integer id,
            String nomCategorie,
            String description,
            Short quotaEmprunt,
            Short dureeEmpruntJours,
            StatutCategorie statutCategorie
    ) {}

    public record CreateCategorieRequest(
            @NotBlank @Size(max = 50) String nomCategorie,
            @Size(max = 255) String description,
            @NotNull Short quotaEmprunt,
            @NotNull Short dureeEmpruntJours,
            StatutCategorie statutCategorie
    ) {}

    public record UpdateCategorieRequest(
            String nomCategorie,
            String description,
            Short quotaEmprunt,
            Short dureeEmpruntJours,
            StatutCategorie statutCategorie
    ) {}

    @GetMapping("/categories")
    public List<CategorieDTO> listerCategories() {
        return jdbc.sql("""
                SELECT id_categorie, nom_categorie, description,
                       quota_emprunt, duree_emprunt_jours, statut_categorie
                FROM categorie_profil
                ORDER BY nom_categorie
                """)
                .query((rs, i) -> new CategorieDTO(
                        rs.getInt("id_categorie"),
                        rs.getString("nom_categorie"),
                        rs.getString("description"),
                        rs.getShort("quota_emprunt"),
                        rs.getShort("duree_emprunt_jours"),
                        StatutCategorie.valueOf(rs.getString("statut_categorie"))
                ))
                .list();
    }

    @PostMapping("/categories")
    @ResponseStatus(HttpStatus.CREATED)
    public CategorieDTO creerCategorie(@Valid @RequestBody CreateCategorieRequest request) {
        CategorieProfil categorie = new CategorieProfil();
        categorie.setNomCategorie(request.nomCategorie());
        categorie.setDescription(request.description());
        categorie.setQuotaEmprunt(request.quotaEmprunt());
        categorie.setDureeEmpruntJours(request.dureeEmpruntJours());
        categorie.setStatutCategorie(request.statutCategorie() != null ? request.statutCategorie() : StatutCategorie.ACTIVE);

        CategorieProfil saved = categorieRepository.save(categorie);
        return listerCategories().stream()
                .filter(c -> c.id().equals(saved.getId()))
                .findFirst()
                .orElseThrow();
    }

    @PutMapping("/categories/{id}")
    public CategorieDTO modifierCategorie(@PathVariable Integer id, @Valid @RequestBody UpdateCategorieRequest request) {
        CategorieProfil categorie = categorieRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Catégorie introuvable"));

        if (request.nomCategorie() != null) categorie.setNomCategorie(request.nomCategorie());
        if (request.description() != null) categorie.setDescription(request.description());
        if (request.quotaEmprunt() != null) categorie.setQuotaEmprunt(request.quotaEmprunt());
        if (request.dureeEmpruntJours() != null) categorie.setDureeEmpruntJours(request.dureeEmpruntJours());
        if (request.statutCategorie() != null) categorie.setStatutCategorie(request.statutCategorie());

        CategorieProfil saved = categorieRepository.save(categorie);
        return listerCategories().stream()
                .filter(c -> c.id().equals(saved.getId()))
                .findFirst()
                .orElseThrow();
    }

    @PatchMapping("/categories/{id}")
    public CategorieDTO patcherCategorie(@PathVariable Integer id, @RequestBody UpdateCategorieRequest request) {
        return modifierCategorie(id, request);
    }

    // ==================== PARAMETRES ====================

    public record ParametreDTO(
            String codeParametre,
            String nomParametre,
            String valeurParametre,
            TypeParametre typeParametre,
            String description,
            LocalDateTime dateModification
    ) {}

    public record UpdateParametreRequest(
            @NotBlank String valeurParametre
    ) {}

    public record CreateStaffAccountRequest(
            @NotBlank @Size(max = 100) String identifiant,
            @NotBlank @Size(min = 12, max = 72) String motDePasse,
            @NotBlank @Size(max = 100) String nom,
            @NotBlank @Size(max = 100) String prenom,
            @NotBlank @Email @Size(max = 254) String email,
            @NotNull RoleUtilisateur role
    ) {}

    public record StaffAccountDTO(
            Integer id,
            String identifiant,
            String email,
            String nom,
            String prenom,
            RoleUtilisateur role,
            boolean codeEmailActif,
            boolean actif
    ) {}
    public record UpdateActifRequest(boolean actif) {}

    @GetMapping("/utilisateurs")
    public List<StaffAccountDTO> listerComptes() {
        return utilisateurRepository.findAll().stream()
                .filter(utilisateur -> utilisateur.getRole() != RoleUtilisateur.ADHERENT)
                .map(utilisateur -> new StaffAccountDTO(
                        utilisateur.getId(), utilisateur.getIdentifiant(), utilisateur.getEmail(),
                        utilisateur.getNom(), utilisateur.getPrenom(), utilisateur.getRole(),
                        true, utilisateur.isActif()))
                .toList();
    }

    @PostMapping("/utilisateurs")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public StaffAccountDTO creerCompte(@Valid @RequestBody CreateStaffAccountRequest request) {
        passwordPolicy.verifier(request.motDePasse());
        if (utilisateurRepository.findByIdentifiantIgnoreCaseOrEmailIgnoreCase(
                request.identifiant(), request.identifiant()).isPresent()) {
            throw new IllegalArgumentException("Identifiant déjà utilisé");
        }
        if (utilisateurRepository.findByIdentifiantIgnoreCaseOrEmailIgnoreCase(
                request.email(), request.email()).isPresent()) {
            throw new IllegalArgumentException("Adresse email déjà utilisée");
        }
        if (request.role() == RoleUtilisateur.ADHERENT) {
            throw new IllegalArgumentException("Les comptes ADHERENT sont créés avec leur profil adhérent");
        }
        Utilisateur utilisateur = new Utilisateur();
        utilisateur.setIdentifiant(request.identifiant());
        utilisateur.setEmail(request.email());
        utilisateur.setNom(request.nom());
        utilisateur.setPrenom(request.prenom());
        utilisateur.setMotDePasseHash(passwordEncoder.encode(request.motDePasse()));
        utilisateur.setRole(request.role());
        utilisateur.setActif(true);
        Utilisateur saved = utilisateurRepository.save(utilisateur);
        return new StaffAccountDTO(
                saved.getId(), saved.getIdentifiant(), saved.getEmail(), saved.getNom(),
                saved.getPrenom(), saved.getRole(), true, saved.isActif());
    }

    @PatchMapping("/utilisateurs/{id}/actif")
    @Transactional
    public StaffAccountDTO modifierEtatCompte(@PathVariable Integer id,
                                               @RequestBody UpdateActifRequest request,
                                               Authentication authentication) {
        Utilisateur cible = utilisateurRepository.findById(id)
                .filter(u -> u.getRole() != RoleUtilisateur.ADHERENT)
                .orElseThrow(() -> new IllegalArgumentException("Compte personnel introuvable"));
        if (authentication != null && authentication.getPrincipal() instanceof Utilisateur courant
                && courant.getId().equals(id) && !request.actif()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Vous ne pouvez pas désactiver votre propre compte.");
        }
        cible.setActif(request.actif());
        utilisateurRepository.save(cible);
        garantirAdministrateurActif();
        return new StaffAccountDTO(cible.getId(), cible.getIdentifiant(), cible.getEmail(), cible.getNom(),
                cible.getPrenom(), cible.getRole(), true, cible.isActif());
    }
    
    private void garantirAdministrateurActif() {
        long comptesActifs = utilisateurRepository.countByRoleAndActif(RoleUtilisateur.ADMIN, true);
        if (comptesActifs == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Il faut conserver au moins un administrateur actif.");
        }
    }

    @GetMapping("/parametres")
    public List<ParametreDTO> listerParametres() {
        return jdbc.sql("""
                SELECT code_parametre, nom_parametre, valeur_parametre,
                       type_parametre, description, date_modification
                FROM parametre
                ORDER BY code_parametre
                """)
                .query((rs, i) -> new ParametreDTO(
                        rs.getString("code_parametre"),
                        rs.getString("nom_parametre"),
                        rs.getString("valeur_parametre"),
                        TypeParametre.valueOf(rs.getString("type_parametre")),
                        rs.getString("description"),
                        rs.getObject("date_modification", LocalDateTime.class)
                ))
                .list();
    }

    @PutMapping("/parametres/{code}")
    public ParametreDTO modifierParametre(@PathVariable String code, @Valid @RequestBody UpdateParametreRequest request) {
        Parametre parametre = parametreRepository.findById(code)
                .orElseThrow(() -> new IllegalArgumentException("Paramètre introuvable"));

        parametre.setValeurParametre(request.valeurParametre());
        Parametre saved = parametreRepository.save(parametre);

        return listerParametres().stream()
                .filter(p -> p.codeParametre().equals(saved.getCodeParametre()))
                .findFirst()
                .orElseThrow();
    }
}
