package com.example.demo.repository;

import com.example.demo.entity.Utilisateur;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Integer> {
    @EntityGraph(attributePaths = {"adherent", "adherent.categorie"})
    Optional<Utilisateur> findByIdentifiantIgnoreCaseOrEmailIgnoreCase(String identifiant, String email);
    boolean existsByRole(com.example.demo.entity.RoleUtilisateur role);
}
