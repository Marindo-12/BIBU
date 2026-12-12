package com.example.demo.repository;


import com.example.demo.entity.Adherent;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AdherentRepository extends JpaRepository<Adherent, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from Adherent x where x.id = :id")
    Optional<Adherent> findForUpdate(@Param("id") Integer id);

    Optional<Adherent> findByNumeroInscription(String numeroInscription);
}
