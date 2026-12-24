package com.example.demo.service;

import com.example.demo.entity.*;
import com.example.demo.repository.*;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(isolation = Isolation.READ_COMMITTED)
public class EmpruntService {

    private final AdherentRepository adherents;
    private final ExemplaireRepository exemplaires;
    private final EmpruntRepository emprunts;
    private final ReservationRepository reservations;

    public EmpruntResultat emprunter(Integer idAdherent, String codeBarres) {
        LocalDateTime maintenant = LocalDateTime.now().truncatedTo(ChronoUnit.SECONDS);

        // Le verrou empêche deux emprunts simultanés de dépasser le quota
        Adherent adherent = adherents.findForUpdate(idAdherent)
                .orElseThrow(() -> introuvable("Adhérent introuvable"));
        if (adherent.getStatutAdherent() != StatutAdherent.ACTIF) {
            throw refus("Adhérent non actif");
        }
        if (emprunts.countEnRetardByAdherent(idAdherent, StatutEmprunt.EN_COURS, maintenant) > 0) {
            throw refus("Emprunt en retard : le compte est bloqué jusqu'au retour des ouvrages concernés");
        }
        CategorieProfil categorie = adherent.getCategorie();
        long actifs = emprunts.countByAdherentIdAndStatutEmprunt(idAdherent, StatutEmprunt.EN_COURS);
        if (actifs >= categorie.getQuotaEmprunt()) {
            throw refus("Quota d'emprunts atteint");
        }

        Exemplaire exemplaire = exemplaires.findByCodeBarres(codeBarres)
                .orElseThrow(() -> introuvable("Exemplaire introuvable"));
        if (exemplaire.getEtat() == EtatExemplaire.DETERIORE) {
            throw refus("Exemplaire détérioré");
        }
        if (exemplaire.getStatutExemplaire() == StatutExemplaire.RESERVE) {
            Reservation reservation = reservations
                    .findByExemplaireAttribueIdAndStatutReservation(exemplaire.getId(), StatutReservation.DISPONIBLE)
                    .filter(r -> r.getAdherent().getId().equals(idAdherent))
                    .filter(r -> r.getDateExpiration().isAfter(maintenant))
                    .orElseThrow(() -> refus("Exemplaire réservé"));
            reservation.setStatutReservation(StatutReservation.SATISFAITE);
            reservation.setDateRetrait(maintenant);
        } else if (exemplaire.getStatutExemplaire() != StatutExemplaire.DISPONIBLE) {
            throw refus("Exemplaire non disponible");
        }

        Emprunt emprunt = new Emprunt();
        emprunt.setAdherent(adherent);
        emprunt.setExemplaire(exemplaire);
        emprunt.setDateEmprunt(maintenant);
        Short dureeOuvrage = exemplaire.getOuvrage().getDureeEmpruntJours();
        int dureeJours = dureeOuvrage != null
                ? dureeOuvrage
                : categorie.getDureeEmpruntJours();
        if (dureeJours < 1 || dureeJours > 30) {
            throw refus("La durée d'emprunt de cet ouvrage doit être comprise entre 1 et 30 jours");
        }
        emprunt.setDateRetourPrevue(maintenant.plusDays(dureeJours));
        exemplaire.setStatutExemplaire(StatutExemplaire.EMPRUNTE);
        return EmpruntResultat.de(emprunts.save(emprunt));
    }

    public EmpruntResultat retourner(Integer idEmprunt) {
        LocalDateTime maintenant = LocalDateTime.now().truncatedTo(ChronoUnit.SECONDS);
        Emprunt emprunt = emprunts.findForUpdate(idEmprunt)
                .orElseThrow(() -> introuvable("Emprunt introuvable"));
        if (emprunt.getStatutEmprunt() != StatutEmprunt.EN_COURS) {
            throw refus("Cet emprunt n'est pas en cours");
        }
        emprunt.setStatutEmprunt(StatutEmprunt.RETOURNE);
        emprunt.setDateRetourEffective(maintenant);

        Exemplaire exemplaire = exemplaires.findForUpdate(emprunt.getExemplaire().getId()).orElseThrow();
        exemplaire.setStatutExemplaire(StatutExemplaire.DISPONIBLE);

        // FIFO : l'exemplaire rendu revient à la plus ancienne réservation
        if (exemplaire.getEtat() != EtatExemplaire.DETERIORE) {
            reservations.findFirstByOuvrageIdAndStatutReservationOrderByDateReservationAscIdAsc(
                            exemplaire.getOuvrage().getId(), StatutReservation.EN_ATTENTE)
                    .ifPresent(r -> {
                        r.setStatutReservation(StatutReservation.DISPONIBLE);
                        r.setExemplaireAttribue(exemplaire);
                        r.setDateMiseDisposition(maintenant);
                        r.setDateExpiration(maintenant.plusHours(48));
                        exemplaire.setStatutExemplaire(StatutExemplaire.RESERVE);
                    });
        }
        return EmpruntResultat.de(emprunt);
    }

    public EmpruntResultat retournerParCodeBarres(String codeBarres) {
        Exemplaire exemplaire = exemplaires.findByCodeBarres(codeBarres)
                .orElseThrow(() -> introuvable("Exemplaire introuvable"));

        Emprunt emprunt = emprunts.findFirstByExemplaireIdAndStatutEmprunt(exemplaire.getId(), StatutEmprunt.EN_COURS)
                .orElseThrow(() -> introuvable("Aucun emprunt en cours pour cet exemplaire"));

        return retourner(emprunt.getId());
    }

    public EmpruntResultat prolonger(Integer idEmprunt) {
        return prolonger(idEmprunt, null);
    }

    public EmpruntResultat prolonger(Integer idEmprunt, Integer idAdherentAutorise) {
        LocalDateTime maintenant = LocalDateTime.now().truncatedTo(ChronoUnit.SECONDS);
        Emprunt emprunt = emprunts.findForUpdate(idEmprunt)
                .orElseThrow(() -> introuvable("Emprunt introuvable"));
        if (emprunt.getStatutEmprunt() != StatutEmprunt.EN_COURS) {
            throw refus("Cet emprunt n'est pas en cours");
        }
        if (idAdherentAutorise != null && !emprunt.getAdherent().getId().equals(idAdherentAutorise)) {
            throw refus("Cet emprunt appartient à un autre adhérent");
        }

        Adherent adherent = emprunt.getAdherent();
        CategorieProfil categorie = adherent.getCategorie();

        // Vérifier le nombre de renouvellements
        Byte maxRenouvellements = 2; // Valeur par défaut, pourrait venir d'un paramètre
        if (emprunt.getNombreRenouvellements() >= maxRenouvellements) {
            throw refus("Nombre maximum de renouvellements atteint");
        }

        // Vérifier s'il y a une réservation en attente sur cet exemplaire
        boolean aReservation = reservations.existsByOuvrageIdAndStatutReservation(
                emprunt.getExemplaire().getOuvrage().getId(), StatutReservation.EN_ATTENTE);
        if (aReservation) {
            throw refus("Une réservation est en attente sur cet exemplaire");
        }

        Short dureeOuvrage = emprunt.getExemplaire().getOuvrage().getDureeEmpruntJours();
        int dureeJours = dureeOuvrage != null
                ? dureeOuvrage
                : categorie.getDureeEmpruntJours();
        emprunt.setDateRetourPrevue(emprunt.getDateRetourPrevue().plusDays(dureeJours));
        emprunt.setNombreRenouvellements((byte) (emprunt.getNombreRenouvellements() + 1));

        return EmpruntResultat.de(emprunts.save(emprunt));
    }

    public EmpruntResultat marquerPerdu(Integer idEmprunt, String observation) {
        Emprunt emprunt = emprunts.findForUpdate(idEmprunt)
                .orElseThrow(() -> introuvable("Emprunt introuvable"));
        if (emprunt.getStatutEmprunt() != StatutEmprunt.EN_COURS) {
            throw refus("Cet emprunt n'est pas en cours");
        }
        if (observation == null || observation.isBlank()) {
            throw refus("Une observation est obligatoire pour déclarer l'ouvrage perdu");
        }

        emprunt.setStatutEmprunt(StatutEmprunt.PERDU);
        emprunt.setObservation(observation.trim());
        Exemplaire exemplaire = exemplaires.findForUpdate(emprunt.getExemplaire().getId())
                .orElseThrow(() -> introuvable("Exemplaire introuvable"));
        exemplaire.setStatutExemplaire(StatutExemplaire.PERDU);
        return EmpruntResultat.de(emprunts.save(emprunt));
    }

    private static RegleMetierException introuvable(String message) {
        return new RegleMetierException(HttpStatus.NOT_FOUND, message);
    }

    private static RegleMetierException refus(String message) {
        return new RegleMetierException(HttpStatus.CONFLICT, message);
    }
}
