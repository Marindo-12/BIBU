package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDateTime;

@Entity
@Table(name = "emprunter")
@Getter
@Setter
public class Emprunt {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_emprunt")
    private Integer id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_adherent")
    private Adherent adherent;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_exemplaire")
    private Exemplaire exemplaire;

    private LocalDateTime dateEmprunt;

    private LocalDateTime dateRetourPrevue;

    private LocalDateTime dateRetourEffective;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private StatutEmprunt statutEmprunt = StatutEmprunt.EN_COURS;

    private Byte nombreRenouvellements = 0;

    private String observation;

    private LocalDateTime rappelEcheanceEnvoyeLe;

    private LocalDateTime rappelRetardEnvoyeLe;

    @Column(name = "code_certificat", length = 6, nullable = false, unique = true)
    private String codeCertificat;

}
