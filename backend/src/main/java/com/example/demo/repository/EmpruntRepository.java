package com.example.demo.repository;


import com.example.demo.entity.Emprunt;
import com.example.demo.entity.StatutEmprunt;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EmpruntRepository extends JpaRepository<Emprunt, Integer> {

    long countByAdherentIdAndStatutEmprunt(Integer idAdherent, StatutEmprunt statut);
}
