package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "categorie_profil")
@Getter
@Setter
public class CategorieProfil {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_categorie")
    private Integer id;

    private String nomCategorie;

    private String description;

    private Short quotaEmprunt;

    private Short dureeEmpruntJours;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private StatutCategorie statutCategorie = StatutCategorie.ACTIVE;

}
