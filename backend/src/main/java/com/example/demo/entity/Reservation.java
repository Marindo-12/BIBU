package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDateTime;

@Entity
@Table(name = "reserver")
@Getter
@Setter
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_reservation")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_adherent")
    private Adherent adherent;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_ouvrage")
    private Ouvrage ouvrage;

    private LocalDateTime dateReservation;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private StatutReservation statutReservation = StatutReservation.EN_ATTENTE;

    private LocalDateTime dateMiseDisposition;

    private LocalDateTime dateExpiration;

    private LocalDateTime dateRetrait;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "id_exemplaire_attribue", referencedColumnName = "id_exemplaire")
    private Exemplaire exemplaireAttribue;

    private LocalDateTime dateAnnulation;

    @Column(name = "code_certificat", length = 6, nullable = false, unique = true)
    private String codeCertificat;

}
