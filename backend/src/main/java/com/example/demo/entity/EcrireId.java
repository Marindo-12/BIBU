package com.example.demo.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.io.Serializable;

@Embeddable
public record EcrireId(
        @Column(name = "id_ouvrage") Integer idOuvrage,
        @Column(name = "id_auteur") Integer idAuteur) implements Serializable {

    public EcrireId() {
        this(null, null);
    }
}
