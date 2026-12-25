package com.example.demo.repository;

import com.example.demo.entity.Emprunt;
import com.example.demo.entity.StatutEmprunt;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EmpruntRepository extends JpaRepository<Emprunt, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from Emprunt x where x.id = :id")
    Optional<Emprunt> findForUpdate(@Param("id") Integer id);

    long countByAdherentIdAndStatutEmprunt(Integer idAdherent, StatutEmprunt statut);

    @Query("select count(x) from Emprunt x where x.adherent.id = :idAdherent " +
            "and x.statutEmprunt = :statut and x.dateRetourPrevue < :maintenant")
    long countEnRetardByAdherent(@Param("idAdherent") Integer idAdherent,
                                 @Param("statut") StatutEmprunt statut,
                                 @Param("maintenant") LocalDateTime maintenant);

    long countByStatutEmprunt(StatutEmprunt statut);

    Optional<Emprunt> findFirstByExemplaireIdAndStatutEmprunt(Integer exemplaireId, StatutEmprunt statut);

    List<Emprunt> findByStatutEmprunt(StatutEmprunt statut);

    boolean existsByCodeCertificat(String codeCertificat);

    Optional<Emprunt> findByCodeCertificat(String codeCertificat);
}
