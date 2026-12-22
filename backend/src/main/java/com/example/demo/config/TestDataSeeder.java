package com.example.demo.config;

import com.example.demo.service.TestDataGenerator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * Seeder qui exécute la génération de données de test au démarrage de l'application
 * lorsque le profil "testdata" est actif.
 */
@Component
@Profile("testdata")
@RequiredArgsConstructor
@Slf4j
@Order(100) // S'exécute après les migrations Flyway
public class TestDataSeeder implements CommandLineRunner {

    private final TestDataGenerator testDataGenerator;

    @Override
    public void run(String... args) {
        log.info("=== Profil 'testdata' actif : lancement de la génération de données de test ===");
        long start = System.currentTimeMillis();

        try {
            testDataGenerator.generate();
            long duration = System.currentTimeMillis() - start;
            log.info("=== Génération de données de test terminée en {} ms ===", duration);
        } catch (Exception e) {
            log.error("Erreur lors de la génération des données de test", e);
            throw new IllegalStateException("Échec de la génération des données de test", e);
        }
    }
}