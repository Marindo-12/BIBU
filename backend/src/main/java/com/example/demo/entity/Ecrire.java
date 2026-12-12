package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "ecrire")
@Getter
@Setter
public class Ecrire {

    @EmbeddedId
    private EcrireId id = new EcrireId();
    
    @MapsId("idOuvrage")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_ouvrage")
    private Ouvrage ouvrage;
    
    @MapsId("idAuteur")
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_auteur")
    private Auteur auteur;
    
    private Short ordreAuteur;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private RoleAuteur roleAuteur = RoleAuteur.AUTEUR;

}
