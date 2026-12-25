package com.example.demo.service;

import com.example.demo.entity.*;
import com.example.demo.repository.AdherentRepository;
import com.example.demo.repository.ExemplaireRepository;
import com.example.demo.repository.OuvrageRepository;
import com.example.demo.repository.ReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class ReservationService {
    private final ReservationRepository reservations;
    private final AdherentRepository adherents;
    private final OuvrageRepository ouvrages;
    private final ExemplaireRepository exemplaires;
    private final CertificateCodeGenerator certificateCodeGenerator;

    @Transactional
    public Reservation creer(Integer idOuvrage, Integer idAdherent, Integer idExemplaire) {
        Adherent adherent = adherents.findForUpdate(idAdherent)
                .orElseThrow(() -> erreur(HttpStatus.NOT_FOUND, "Adhérent introuvable"));
        Ouvrage ouvrage = ouvrages.findById(idOuvrage)
                .orElseThrow(() -> erreur(HttpStatus.NOT_FOUND, "Ouvrage introuvable"));
        if (reservations.existsByAdherentIdAndOuvrageIdAndStatutReservationIn(idAdherent, idOuvrage,
                List.of(StatutReservation.EN_ATTENTE, StatutReservation.DISPONIBLE))) {
            throw erreur(HttpStatus.CONFLICT, "Réservation déjà existante pour cet ouvrage");
        }

        LocalDateTime maintenant = LocalDateTime.now().withNano(0);
        Reservation r = new Reservation();
        r.setAdherent(adherent);
        r.setOuvrage(ouvrage);
        r.setDateReservation(maintenant);
        String codeCertificat;
        do {
            codeCertificat = certificateCodeGenerator.generate();
        } while (reservations.existsByCodeCertificat(codeCertificat));
        r.setCodeCertificat(codeCertificat);

        Exemplaire exemplaire = null;
        if (idExemplaire != null) {
            exemplaire = exemplaires.findForUpdate(idExemplaire)
                    .orElseThrow(() -> erreur(HttpStatus.NOT_FOUND, "Exemplaire introuvable"));
            if (!exemplaire.getOuvrage().getId().equals(idOuvrage)
                    || exemplaire.getStatutExemplaire() != StatutExemplaire.DISPONIBLE
                    || reservations.existsByExemplaireAttribueIdAndStatutReservation(idExemplaire, StatutReservation.DISPONIBLE)) {
                throw erreur(HttpStatus.CONFLICT, "Cet exemplaire vient d'être réservé ou n'est pas disponible");
            }
        } else {
            boolean fileExiste = reservations.existsByOuvrageIdAndStatutReservation(idOuvrage, StatutReservation.EN_ATTENTE);
            if (!fileExiste) {
                exemplaire = exemplaires.findAvailableForUpdate(idOuvrage, StatutExemplaire.DISPONIBLE)
                        .stream().findFirst().orElse(null);
            }
        }

        if (exemplaire == null) {
            r.setStatutReservation(StatutReservation.EN_ATTENTE);
        } else {
            r.setStatutReservation(StatutReservation.DISPONIBLE);
            r.setExemplaireAttribue(exemplaire);
            r.setDateMiseDisposition(maintenant);
            r.setDateExpiration(maintenant.plusHours(48));
            exemplaire.setStatutExemplaire(StatutExemplaire.RESERVE);
        }
        return reservations.saveAndFlush(r);
    }

    @Transactional
    public Reservation annuler(Integer id) {
        Reservation r = reservations.findForUpdate(id)
                .orElseThrow(() -> erreur(HttpStatus.NOT_FOUND, "Réservation introuvable"));
        if (r.getStatutReservation() != StatutReservation.EN_ATTENTE
                && r.getStatutReservation() != StatutReservation.DISPONIBLE) {
            throw erreur(HttpStatus.CONFLICT, "Impossible d'annuler cette réservation");
        }
        Exemplaire exemplaire = r.getExemplaireAttribue() == null ? null
                : exemplaires.findForUpdate(r.getExemplaireAttribue().getId()).orElseThrow();
        LocalDateTime maintenant = LocalDateTime.now().withNano(0);
        r.setStatutReservation(StatutReservation.ANNULEE);
        r.setDateAnnulation(maintenant);
        if (exemplaire != null) {
            r.setExemplaireAttribue(null);
            r.setDateMiseDisposition(null);
            r.setDateExpiration(null);
            attribuerOuLiberer(r.getOuvrage().getId(), exemplaire, maintenant);
        }
        return reservations.saveAndFlush(r);
    }

    @Transactional
    public int expirer() {
        LocalDateTime maintenant = LocalDateTime.now().withNano(0);
        List<Reservation> expirees = reservations.findExpiredForUpdate(maintenant);
        for (Reservation r : expirees) {
            Exemplaire exemplaire = exemplaires.findForUpdate(r.getExemplaireAttribue().getId()).orElseThrow();
            r.setStatutReservation(StatutReservation.EXPIREE);
            r.setExemplaireAttribue(null);
            r.setDateMiseDisposition(null);
            r.setDateExpiration(null);
            attribuerOuLiberer(r.getOuvrage().getId(), exemplaire, maintenant);
        }
        reservations.flush();
        return expirees.size();
    }

    private void attribuerOuLiberer(Integer ouvrageId, Exemplaire exemplaire, LocalDateTime maintenant) {
        exemplaire.setStatutExemplaire(StatutExemplaire.DISPONIBLE);
        if (exemplaire.getEtat() != EtatExemplaire.DETERIORE) {
            reservations.findFirstByOuvrageIdAndStatutReservationOrderByDateReservationAscIdAsc(
                    ouvrageId, StatutReservation.EN_ATTENTE).ifPresent(attente -> {
                attente.setStatutReservation(StatutReservation.DISPONIBLE);
                attente.setExemplaireAttribue(exemplaire);
                attente.setDateMiseDisposition(maintenant);
                attente.setDateExpiration(maintenant.plusHours(48));
                exemplaire.setStatutExemplaire(StatutExemplaire.RESERVE);
            });
        }
    }

    private static RegleMetierException erreur(HttpStatus status, String message) {
        return new RegleMetierException(status, message);
    }
}
