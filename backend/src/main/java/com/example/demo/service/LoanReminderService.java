package com.example.demo.service;

import com.example.demo.entity.Emprunt;
import com.example.demo.entity.StatutEmprunt;
import com.example.demo.repository.EmpruntRepository;
import jakarta.mail.internet.AddressException;
import jakarta.mail.internet.InternetAddress;
import java.time.Clock;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class LoanReminderService {

    private final EmpruntRepository emprunts;
    private final JavaMailSender mailSender;
    private final JdbcClient jdbc;
    private final Clock clock;

    @Value("${spring.mail.username:}")
    private String smtpUsername;

    @Value("${spring.mail.password:}")
    private String smtpPassword;

    @Value("${app.mail.from:}")
    private String fromAddress;

    @Scheduled(fixedDelayString = "${app.loans.reminder-check-ms:3600000}")
    @Transactional
    public void envoyerRappels() {
        if (smtpUsername.isBlank() || smtpPassword.isBlank() || fromAddress.isBlank()) {
            return;
        }
        try {
            new InternetAddress(fromAddress, true).validate();
        } catch (AddressException exception) {
            return;
        }

        LocalDateTime maintenant = LocalDateTime.now(clock).truncatedTo(ChronoUnit.SECONDS);
        for (Emprunt emprunt : emprunts.findByStatutEmprunt(StatutEmprunt.EN_COURS)) {
            LocalDateTime echeance = emprunt.getDateRetourPrevue();
            if (echeance == null) {
                continue;
            }

            Boolean alertesRetards = jdbc.sql("""
                            SELECT COALESCE(pn.alertes_retards, TRUE)
                            FROM utilisateur u
                            JOIN adherent a ON a.id_adherent = u.id_adherent
                            LEFT JOIN preference_notification pn ON pn.id_utilisateur = u.id_utilisateur
                            WHERE a.id_adherent = ?
                            """)
                    .param(emprunt.getAdherent().getId())
                    .query(Boolean.class)
                    .optional()
                    .orElse(true);
            if (!Boolean.TRUE.equals(alertesRetards)) {
                continue;
            }

            long joursRestants = ChronoUnit.DAYS.between(
                    maintenant.toLocalDate(), echeance.toLocalDate());

            if (echeance.isBefore(maintenant) && emprunt.getRappelRetardEnvoyeLe() == null) {
                if (envoyer(emprunt,
                        "Retour en retard — " + emprunt.getExemplaire().getOuvrage().getTitre(),
                        "Le retour de l’ouvrage « " + emprunt.getExemplaire().getOuvrage().getTitre()
                                + " » était prévu le " + echeance.toLocalDate()
                                + ". Il est maintenant en retard. Retournez-le dès que possible ou contactez la bibliothèque.")) {
                    emprunt.setRappelRetardEnvoyeLe(maintenant);
                }
            } else if (joursRestants >= 0 && joursRestants <= 5
                    && emprunt.getRappelEcheanceEnvoyeLe() == null) {
                if (envoyer(emprunt,
                        "Rappel : retour dans " + joursRestants + " jour(s)",
                        "L’ouvrage « " + emprunt.getExemplaire().getOuvrage().getTitre()
                                + " » doit être retourné le " + echeance.toLocalDate()
                                + ". Vous pouvez aussi le prolonger depuis votre espace.")) {
                    emprunt.setRappelEcheanceEnvoyeLe(maintenant);
                }
            }
        }
        emprunts.saveAll(emprunts.findByStatutEmprunt(StatutEmprunt.EN_COURS));
    }

    private boolean envoyer(Emprunt emprunt, String sujet, String texte) {
        String email = emprunt.getAdherent().getEmail();
        if (email == null || email.isBlank()) {
            return false;
        }
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(email.trim());
        message.setSubject(sujet);
        message.setText(texte);
        try {
            mailSender.send(message);
            return true;
        } catch (MailException ignored) {
            return false;
        }
    }
}
