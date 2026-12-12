package com.example.demo.repository;

import com.example.demo.entity.Emprunt;
import com.example.demo.entity.StatutEmprunt;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmpruntRepository extends JpaRepository<Emprunt, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from Emprunt x where x.id = :id")
    Optional<Emprunt> findForUpdate(@Param("id") Integer id);

    long countByAdherentIdAndStatutEmprunt(Integer idAdherent, StatutEmprunt statut);

    long countByStatutEmprunt(StatutEmprunt statut);

    Optional<Emprunt> findFirstByExemplaireIdAndStatutEmprunt(Integer exemplaireId, StatutEmprunt statut);
}
