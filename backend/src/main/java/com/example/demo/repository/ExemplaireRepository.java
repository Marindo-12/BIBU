package com.example.demo.repository;


import com.example.demo.entity.Exemplaire;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ExemplaireRepository extends JpaRepository<Exemplaire, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select x from Exemplaire x where x.id = :id")
    Optional<Exemplaire> findForUpdate(@Param("id") Integer id);
}
