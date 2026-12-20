package com.example.demo.security;

import com.example.demo.entity.RoleUtilisateur;
import com.example.demo.entity.Utilisateur;
import com.example.demo.repository.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AdminBootstrap implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcClient jdbc;
    private final PasswordPolicy passwordPolicy;

    @Value("${app.bootstrap-admin.identifiant:}")
    private String identifiant;

    @Value("${app.bootstrap-admin.mot-de-passe:}")
    private String motDePasse;

    @Value("${app.bootstrap-admin.email:}")
    private String email;

    @Value("${app.bootstrap-admin.nom:}")
    private String nom;

    @Value("${app.bootstrap-admin.prenom:}")
    private String prenom;

    @Override
    public void run(ApplicationArguments args) {
        Utilisateur adminExistant = utilisateurRepository.findAll().stream()
                .filter(utilisateur -> utilisateur.getRole() == RoleUtilisateur.ADMIN)
                .filter(utilisateur -> utilisateur.getIdentifiant().equalsIgnoreCase(identifiant))
                .findFirst()
                .orElse(null);
        if (adminExistant != null) {
            if ((adminExistant.getEmail() == null || adminExistant.getEmail().isBlank()) && !email.isBlank()) {
                adminExistant.setEmail(email);
                utilisateurRepository.save(adminExistant);
                log.info("Adresse e-mail ajoutée au compte administrateur configuré.");
            }
            return;
        }
        if (utilisateurRepository.existsByRole(RoleUtilisateur.ADMIN)) {
            return;
        }
        if (identifiant.isBlank() || motDePasse.isBlank() || email.isBlank()) {
            log.warn("Aucun compte ADMIN configuré. Définissez BOOTSTRAP_ADMIN_IDENTIFIANT, BOOTSTRAP_ADMIN_MOT_DE_PASSE et BOOTSTRAP_ADMIN_EMAIL.");
            return;
        }
        if (!passwordPolicy.estValide(motDePasse)) {
            throw new IllegalStateException("Le mot de passe initial ADMIN ne respecte pas la politique de sécurité : "
                    + passwordPolicy.message());
        }

        Utilisateur admin = new Utilisateur();
        admin.setIdentifiant(identifiant);
        admin.setEmail(email);
        admin.setNom(nom.isBlank() ? "Administrateur" : nom);
        admin.setPrenom(prenom.isBlank() ? "SGBIB" : prenom);
        admin.setMotDePasseHash(passwordEncoder.encode(motDePasse));
        admin.setRole(RoleUtilisateur.ADMIN);
        admin.setActif(true);
        Utilisateur saved = utilisateurRepository.save(admin);
        for (var privilege : com.example.demo.entity.PrivilegeUtilisateur.values()) {
            jdbc.sql("INSERT INTO utilisateur_privilege (id_utilisateur, privilege) VALUES (:id, :privilege)")
                    .param("id", saved.getId()).param("privilege", privilege.name()).update();
        }
        log.info("Compte administrateur initial créé à partir de la configuration.");
    }
}
