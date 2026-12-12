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
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AdminBootstrap implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;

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
        if (utilisateurRepository.existsByRole(RoleUtilisateur.ADMIN)) {
            return;
        }
        if (identifiant.isBlank() || motDePasse.isBlank()) {
            log.warn("Aucun compte ADMIN configuré. Définissez BOOTSTRAP_ADMIN_IDENTIFIANT et BOOTSTRAP_ADMIN_MOT_DE_PASSE.");
            return;
        }
        if (motDePasse.length() < 12) {
            throw new IllegalStateException("Le mot de passe initial ADMIN doit contenir au moins 12 caractères");
        }

        Utilisateur admin = new Utilisateur();
        admin.setIdentifiant(identifiant);
        admin.setEmail(email.isBlank() ? null : email);
        admin.setNom(nom.isBlank() ? "Administrateur" : nom);
        admin.setPrenom(prenom.isBlank() ? "BIBU" : prenom);
        admin.setMotDePasseHash(passwordEncoder.encode(motDePasse));
        admin.setRole(RoleUtilisateur.ADMIN);
        admin.setActif(true);
        utilisateurRepository.save(admin);
        log.info("Compte administrateur initial créé à partir de la configuration.");
    }
}
