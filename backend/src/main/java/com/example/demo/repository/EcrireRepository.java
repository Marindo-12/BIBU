package com.example.demo.repository;


import com.example.demo.entity.Ecrire;
import com.example.demo.entity.EcrireId;
import org.springframework.data.jpa.repository.JpaRepository;

public interface EcrireRepository extends JpaRepository<Ecrire, EcrireId> {
}
