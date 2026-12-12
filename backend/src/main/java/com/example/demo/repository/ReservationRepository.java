package com.example.demo.repository;


import com.example.demo.entity.Reservation;
import com.example.demo.entity.StatutReservation;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReservationRepository extends JpaRepository<Reservation, Integer> {

    // File FIFO : la plus ancienne réservation, puis le plus petit identifiant
    Optional<Reservation> findFirstByOuvrageIdAndStatutReservationOrderByDateReservationAscIdAsc(
            Integer idOuvrage, StatutReservation statut);
}
