package com.example.demo.repository;

import com.example.demo.entity.Reservation;
import com.example.demo.entity.StatutReservation;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;

public interface ReservationRepository extends JpaRepository<Reservation, Integer> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Reservation r where r.id = :id")
    Optional<Reservation> findForUpdate(@Param("id") Integer id);

    // File FIFO : la plus ancienne réservation, puis le plus petit identifiant
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Reservation> findFirstByOuvrageIdAndStatutReservationOrderByDateReservationAscIdAsc(
            Integer idOuvrage, StatutReservation statut);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Reservation> findByExemplaireAttribueIdAndStatutReservation(
            Integer idExemplaire, StatutReservation statut);

    boolean existsByExemplaireAttribueIdAndStatutReservation(Integer idExemplaire, StatutReservation statut);

    boolean existsByOuvrageIdAndStatutReservation(Integer idOuvrage, StatutReservation statut);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Reservation r where r.statutReservation = com.example.demo.entity.StatutReservation.DISPONIBLE and r.dateExpiration <= :maintenant order by r.dateExpiration, r.id")
    List<Reservation> findExpiredForUpdate(@Param("maintenant") LocalDateTime maintenant);

    boolean existsByAdherentIdAndOuvrageIdAndStatutReservationIn(
            Integer idAdherent, Integer idOuvrage, List<StatutReservation> statuts);

    long countByStatutReservationIn(List<StatutReservation> statuts);

    boolean existsByCodeCertificat(String codeCertificat);

    Optional<Reservation> findByCodeCertificat(String codeCertificat);
}
