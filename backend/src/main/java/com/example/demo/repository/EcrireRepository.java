package com.example.demo.repository;


import com.example.demo.entity.Ecrire;
import com.example.demo.entity.EcrireId;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface EcrireRepository extends JpaRepository<Ecrire, EcrireId> {
    List<Ecrire> findByAuteurIdOrderByOrdreAuteur(Integer auteurId);
    long countByOuvrageId(Integer ouvrageId);
}
