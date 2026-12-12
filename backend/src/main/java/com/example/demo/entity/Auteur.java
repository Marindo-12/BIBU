package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;

@Entity
@Table(name = "auteur")
@Getter
@Setter
public class Auteur {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_auteur")
    private Integer id;

    private String nomAuteur;

    private String prenomAuteur;

    private String nationalite;

    private LocalDate dateNaissance;

    private LocalDate dateDeces;

    private String biographie;

}
