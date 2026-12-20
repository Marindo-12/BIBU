package com.example.demo.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import lombok.Getter;
import lombok.Setter;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.EnumSet;
import java.util.Set;

@Entity
@Table(name = "utilisateur")
@Getter
@Setter
public class Utilisateur implements UserDetails {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_utilisateur")
    private Integer id;

    @Column(name = "identifiant", nullable = false, unique = true, length = 100)
    private String identifiant;

    @Column(length = 254, unique = true)
    private String email;

    @Column(nullable = false, length = 100)
    private String nom;

    @Column(nullable = false, length = 100)
    private String prenom;

    @Column(name = "mot_de_passe_hash", nullable = false)
    private String motDePasseHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private RoleUtilisateur role;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_adherent", unique = true)
    private Adherent adherent;

    @Column(name = "code_2fa_hash", length = 64)
    private String code2faHash;

    @Column(name = "code_2fa_expire_le")
    private LocalDateTime code2faExpireLe;

    @Column(name = "code_2fa_envoye_le")
    private LocalDateTime code2faEnvoyeLe;

    @Column(name = "code_2fa_tentatives", nullable = false)
    private int code2faTentatives;

    @Column(name = "echecs_connexion", nullable = false)
    private int echecsConnexion;

    @Column(name = "verrouillage_connexion_jusqua")
    private LocalDateTime verrouillageConnexionJusqua;

    @Column(name = "reset_mot_de_passe_hash", length = 64, unique = true)
    private String resetMotDePasseHash;

    @Column(name = "reset_mot_de_passe_expire_le")
    private LocalDateTime resetMotDePasseExpireLe;

    @Column(name = "reset_mot_de_passe_demande_le")
    private LocalDateTime resetMotDePasseDemandeLe;

    @Column(nullable = false)
    private boolean actif = true;

    @Transient
    private Set<PrivilegeUtilisateur> privileges = EnumSet.noneOf(PrivilegeUtilisateur.class);

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        List<SimpleGrantedAuthority> authorities = new java.util.ArrayList<>();
        authorities.add(new SimpleGrantedAuthority("ROLE_" + role.name()));
        privileges.forEach(privilege -> authorities.add(new SimpleGrantedAuthority("PERM_" + privilege.name())));
        return authorities;
    }

    @Override
    public String getPassword() {
        return motDePasseHash;
    }

    @Override
    public String getUsername() {
        return identifiant;
    }

    @Override
    public boolean isEnabled() {
        return actif;
    }
}
