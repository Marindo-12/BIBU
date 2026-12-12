package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.LocalDateTime;

@Entity
@Table(name = "parametre")
@Getter
@Setter
public class Parametre {

    @Id
    private String codeParametre;
    
    private String nomParametre;

    private String valeurParametre;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private TypeParametre typeParametre;

    private String description;

    @Column(insertable = false, updatable = false)
    private LocalDateTime dateModification;
}
