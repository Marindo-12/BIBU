package com.example.demo.service;

import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class ReservationExpirationScheduler {
    private final ReservationService reservations;

    @Scheduled(fixedDelayString = "${app.reservations.expiration-check-ms:60000}")
    public void expirerReservationsDisponibles() {
        reservations.expirer();
    }
}
