package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDate;

@Entity
@Table(name = "adherent")
@Getter
@Setter
public class Adherent {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_adherent")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_categorie")
    private CategorieProfil categorie;

    private String nom;

    private String prenom;

    private String numeroInscription;

    private String email;

    private String telephone;

    private String adresse;

    private LocalDate dateNaissance;

    private LocalDate dateInscription;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private StatutAdherent statutAdherent = StatutAdherent.ACTIF;

}
