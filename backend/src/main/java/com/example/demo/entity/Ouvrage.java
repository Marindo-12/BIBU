package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "ouvrage")
@Getter
@Setter
public class Ouvrage {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_ouvrage")
    private Integer id;

    private String isbn;

    private String titre;

    private String sousTitre;

    private String edition;

    private Short anneePublication;

    private String langue;

    private String editeur;

    private String resume;

    private String domaine;

    private String classification;

    @Column(name = "couverture_url", length = 500)
    private String couvertureUrl;
    
    @Column(name = "duree_emprunt_jours")
    private Short dureeEmpruntJours;

}
