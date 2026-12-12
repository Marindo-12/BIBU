package com.example.demo.service;

import com.example.demo.entity.Emprunt;
import com.example.demo.entity.StatutEmprunt;
import java.time.LocalDateTime;

public record EmpruntResultat(Integer id, StatutEmprunt statut, LocalDateTime dateEmprunt,
                              LocalDateTime dateRetourPrevue, LocalDateTime dateRetourEffective) {

    static EmpruntResultat de(Emprunt e) {
        return new EmpruntResultat(e.getId(), e.getStatutEmprunt(), e.getDateEmprunt(),
                e.getDateRetourPrevue(), e.getDateRetourEffective());
    }
}
