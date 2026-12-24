package com.example.demo.repository;

import com.example.demo.entity.Utilisateur;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UtilisateurRepository extends JpaRepository<Utilisateur, Integer> {
    @EntityGraph(attributePaths = {"adherent", "adherent.categorie"})
    Optional<Utilisateur> findByIdentifiantIgnoreCaseOrEmailIgnoreCase(String identifiant, String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from Utilisateur u where lower(u.email) = lower(:email)")
    Optional<Utilisateur> findForPasswordResetByEmail(@Param("email") String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from Utilisateur u where u.resetMotDePasseHash = :tokenHash")
    Optional<Utilisateur> findForPasswordResetByTokenHash(@Param("tokenHash") String tokenHash);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from Utilisateur u where lower(u.identifiant) = lower(:identifiant) " +
            "or lower(u.email) = lower(:identifiant)")
    Optional<Utilisateur> findForLoginAttempt(@Param("identifiant") String identifiant);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select u from Utilisateur u where u.id = :id")
    Optional<Utilisateur> findForLoginAttemptById(@Param("id") Integer id);

    boolean existsByRole(com.example.demo.entity.RoleUtilisateur role);
    long countByRoleAndActif(com.example.demo.entity.RoleUtilisateur role, boolean actif);
}
