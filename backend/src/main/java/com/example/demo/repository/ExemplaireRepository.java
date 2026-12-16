package com.example.demo.repository;

import com.example.demo.entity.Exemplaire;
import com.example.demo.entity.StatutExemplaire;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ExemplaireRepository extends JpaRepository<Exemplaire, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from Exemplaire x where x.id = :id")
    Optional<Exemplaire> findForUpdate(@Param("id") Integer id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select e from Exemplaire e where e.ouvrage.id = :ouvrageId and e.statutExemplaire = :statut order by e.id")
    List<Exemplaire> findAvailableForUpdate(@Param("ouvrageId") Integer ouvrageId,
                                            @Param("statut") StatutExemplaire statut);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Exemplaire> findByCodeBarres(String codeBarres);

    boolean existsByCodeBarres(String codeBarres);

    @Query("select e.codeBarres from Exemplaire e")
    List<String> findAllCodesBarres();

    long countByStatutExemplaire(StatutExemplaire statut);

    long countByStatutExemplaireIn(List<StatutExemplaire> statuts);
}
