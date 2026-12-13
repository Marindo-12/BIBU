package com.example.demo.repository;


import com.example.demo.entity.Ouvrage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface OuvrageRepository extends JpaRepository<Ouvrage, Integer> {

    @Query("select o.isbn from Ouvrage o where o.isbn is not null and o.isbn <> ''")
    List<String> findAllIsbns();
}
