package com.example.demo.service;

import com.example.demo.entity.Auteur;
import com.example.demo.entity.Ecrire;
import com.example.demo.entity.Exemplaire;
import com.example.demo.entity.Ouvrage;
import com.example.demo.repository.AuteurRepository;
import com.example.demo.repository.EcrireRepository;
import com.example.demo.repository.ExemplaireRepository;
import com.example.demo.repository.OuvrageRepository;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class ImportOuvrageServiceTest {

    @Test
    void rejectsDuplicateIdentifiersWithoutWritingAnything() {
        OuvrageRepository ouvrages = mock(OuvrageRepository.class);
        AuteurRepository auteurs = mock(AuteurRepository.class);
        EcrireRepository liens = mock(EcrireRepository.class);
        ExemplaireRepository exemplaires = mock(ExemplaireRepository.class);
        when(ouvrages.findAllIsbns()).thenReturn(List.of("9782100821234"));
        when(exemplaires.findAllCodesBarres()).thenReturn(List.of("EX000001"));
        ImportOuvrageService service = new ImportOuvrageService(ouvrages, auteurs, liens, exemplaires);

        var book = new ImportOuvrageService.ImportOuvrage(
                "978-2-10-082123-4", "Ouvrage valide", null, null, 2024,
                null, null, null, null, null, List.of(),
                List.of(new ImportOuvrageService.ImportExemplaire(
                        "ex000001", "neuf", "R1", LocalDate.of(2026, 1, 15),
                        BigDecimal.ZERO, "disponible"))
        );

        ImportOuvrageService.ImportValidationException exception = assertThrows(
                ImportOuvrageService.ImportValidationException.class,
                () -> service.importer(new ImportOuvrageService.ImportOuvragesRequest(List.of(book)))
        );

        assertEquals(2, exception.getErreurs().size());
        verify(ouvrages, never()).save(any(Ouvrage.class));
        verify(auteurs, never()).save(any(Auteur.class));
        verify(liens, never()).save(any(Ecrire.class));
        verify(exemplaires, never()).save(any(Exemplaire.class));
    }

    @Test
    void createsBooksAndCopiesWhileReusingAnAuthorAcrossBooks() {
        OuvrageRepository ouvrages = mock(OuvrageRepository.class);
        AuteurRepository auteurs = mock(AuteurRepository.class);
        EcrireRepository liens = mock(EcrireRepository.class);
        ExemplaireRepository exemplaires = mock(ExemplaireRepository.class);
        when(ouvrages.findAllIsbns()).thenReturn(List.of());
        when(exemplaires.findAllCodesBarres()).thenReturn(List.of());
        when(auteurs.findAll()).thenReturn(List.of());
        AtomicInteger nextOuvrageId = new AtomicInteger();
        when(ouvrages.save(any(Ouvrage.class))).thenAnswer(call -> {
            Ouvrage ouvrage = call.getArgument(0);
            ouvrage.setId(nextOuvrageId.incrementAndGet());
            return ouvrage;
        });
        when(auteurs.save(any(Auteur.class))).thenAnswer(call -> {
            Auteur auteur = call.getArgument(0);
            auteur.setId(1);
            return auteur;
        });

        ImportOuvrageService service = new ImportOuvrageService(ouvrages, auteurs, liens, exemplaires);
        var author = new ImportOuvrageService.ImportAuteur(
                "Dupont", "Jean", "Française", LocalDate.of(1980, 5, 12),
                null, null, null);
        var first = new ImportOuvrageService.ImportOuvrage(
                "9782100821234", "Premier ouvrage", null, null, 2024,
                "Français", "Dunod", null, "Informatique", "004.2", List.of(author),
                List.of(new ImportOuvrageService.ImportExemplaire(
                        "EX000001", "abîmé", "RAY-A01", LocalDate.of(2026, 1, 15),
                        new BigDecimal("250.00"), "disponible"))
        );
        var second = new ImportOuvrageService.ImportOuvrage(
                null, "Deuxième ouvrage", null, null, null,
                null, null, null, null, null, List.of(author), List.of()
        );

        ImportOuvrageService.RapportImportation report = service.importer(
                new ImportOuvrageService.ImportOuvragesRequest(List.of(first, second)));

        assertEquals(2, report.ouvragesImportes());
        assertEquals(1, report.auteursCrees());
        assertEquals(1, report.auteursReutilises());
        assertEquals(1, report.exemplairesCrees());
        assertEquals(0, report.elementsIgnores());
        verify(ouvrages, times(2)).save(any(Ouvrage.class));
        verify(auteurs, times(1)).save(any(Auteur.class));
        verify(liens, times(2)).save(any(Ecrire.class));
        verify(exemplaires, times(1)).save(any(Exemplaire.class));
    }

    @Test
    void reusesExistingAuthorWithoutCreatingADuplicate() {
        OuvrageRepository ouvrages = mock(OuvrageRepository.class);
        AuteurRepository auteurs = mock(AuteurRepository.class);
        EcrireRepository liens = mock(EcrireRepository.class);
        ExemplaireRepository exemplaires = mock(ExemplaireRepository.class);
        Auteur existingAuthor = new Auteur();
        existingAuthor.setId(7);
        existingAuthor.setNomAuteur("Dupont");
        existingAuthor.setPrenomAuteur("Jean");
        when(ouvrages.findAllIsbns()).thenReturn(List.of());
        when(exemplaires.findAllCodesBarres()).thenReturn(List.of());
        when(auteurs.findAll()).thenReturn(List.of(existingAuthor));
        when(ouvrages.save(any(Ouvrage.class))).thenAnswer(call -> {
            Ouvrage ouvrage = call.getArgument(0);
            ouvrage.setId(1);
            return ouvrage;
        });

        ImportOuvrageService service = new ImportOuvrageService(ouvrages, auteurs, liens, exemplaires);
        var book = new ImportOuvrageService.ImportOuvrage(
                null, "Ouvrage", null, null, null, null, null, null, null, null,
                List.of(new ImportOuvrageService.ImportAuteur(
                        " DUPONT ", "jean", null, null, null, null, null)),
                List.of());

        ImportOuvrageService.RapportImportation report = service.importer(
                new ImportOuvrageService.ImportOuvragesRequest(List.of(book)));

        assertEquals(1, report.auteursReutilises());
        assertEquals(0, report.auteursCrees());
        verify(auteurs, never()).save(any(Auteur.class));
        verify(liens).save(any(Ecrire.class));
    }
}
