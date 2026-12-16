package com.example.demo.service;

import com.example.demo.entity.*;
import com.example.demo.repository.AdherentRepository;
import com.example.demo.repository.ExemplaireRepository;
import com.example.demo.repository.OuvrageRepository;
import com.example.demo.repository.ReservationRepository;
import org.junit.jupiter.api.Test;

import java.util.Optional;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class ReservationServiceConcurrencyTest {
    @Test
    void deuxReservationsSimultaneesDuMemeExemplaireUneSeuleReussit() throws Exception {
        status.set(StatutExemplaire.DISPONIBLE);
        ReservationRepository reservations = mock(ReservationRepository.class);
        AdherentRepository adherents = mock(AdherentRepository.class);
        OuvrageRepository ouvrages = mock(OuvrageRepository.class);
        ExemplaireRepository exemplaires = mock(ExemplaireRepository.class);
        ReservationService service = new ReservationService(reservations, adherents, ouvrages, exemplaires);

        Ouvrage ouvrage = mock(Ouvrage.class);
        when(ouvrage.getId()).thenReturn(10);
        when(ouvrages.findById(10)).thenReturn(Optional.of(ouvrage));
        when(adherents.findForUpdate(anyInt())).thenAnswer(inv -> {
            Adherent a = mock(Adherent.class);
            when(a.getId()).thenReturn(inv.getArgument(0));
            return Optional.of(a);
        });
        Exemplaire exemplaire = mock(Exemplaire.class);
        when(exemplaire.getId()).thenReturn(25);
        when(exemplaire.getOuvrage()).thenReturn(ouvrage);
        when(exemplaire.getEtat()).thenReturn(EtatExemplaire.BON);
        when(exemplaire.getStatutExemplaire()).thenAnswer(inv -> status.get());
        when(exemplaires.findForUpdate(25)).thenAnswer(inv -> {
            synchronized (status) {
                return Optional.of(exemplaire);
            }
        });
        when(reservations.existsByAdherentIdAndOuvrageIdAndStatutReservationIn(anyInt(), eq(10), anyList()))
                .thenReturn(false);
        when(reservations.existsByExemplaireAttribueIdAndStatutReservation(25, StatutReservation.DISPONIBLE))
                .thenAnswer(inv -> {
                    synchronized (status) {
                        if (status.get() == StatutExemplaire.RESERVE) return true;
                        status.set(StatutExemplaire.RESERVE);
                        return false;
                    }
                });
        AtomicInteger ids = new AtomicInteger();
        when(reservations.saveAndFlush(any(Reservation.class))).thenAnswer(inv -> {
            Reservation r = inv.getArgument(0);
            r.setId(ids.incrementAndGet());
            return r;
        });

        CountDownLatch depart = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Future<Boolean> premier = pool.submit(() -> reserver(service, depart, 1));
            Future<Boolean> second = pool.submit(() -> reserver(service, depart, 2));
            depart.countDown();
            assertEquals(1, (premier.get() ? 1 : 0) + (second.get() ? 1 : 0));
        } finally {
            pool.shutdownNow();
        }
    }

    private static final java.util.concurrent.atomic.AtomicReference<StatutExemplaire> status =
            new java.util.concurrent.atomic.AtomicReference<>(StatutExemplaire.DISPONIBLE);

    private static boolean reserver(ReservationService service, CountDownLatch depart, int adherent) throws Exception {
        depart.await();
        try {
            service.creer(10, adherent, 25);
            return true;
        } catch (RegleMetierException conflit) {
            return false;
        }
    }
}
