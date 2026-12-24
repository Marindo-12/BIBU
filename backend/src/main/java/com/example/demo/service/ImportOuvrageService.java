package com.example.demo.service;

import com.fasterxml.jackson.annotation.JsonAlias;
import com.example.demo.entity.Auteur;
import com.example.demo.entity.Ecrire;
import com.example.demo.entity.EcrireId;
import com.example.demo.entity.EtatExemplaire;
import com.example.demo.entity.Exemplaire;
import com.example.demo.entity.Ouvrage;
import com.example.demo.entity.RoleAuteur;
import com.example.demo.entity.StatutExemplaire;
import com.example.demo.repository.AuteurRepository;
import com.example.demo.repository.EcrireRepository;
import com.example.demo.repository.ExemplaireRepository;
import com.example.demo.repository.OuvrageRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class ImportOuvrageService {
    private static final BigDecimal MAX_PRICE = new BigDecimal("99999999.99");

    private final OuvrageRepository ouvrageRepository;
    private final AuteurRepository auteurRepository;
    private final EcrireRepository ecrireRepository;
    private final ExemplaireRepository exemplaireRepository;

    public ImportOuvrageService(
            OuvrageRepository ouvrageRepository,
            AuteurRepository auteurRepository,
            EcrireRepository ecrireRepository,
            ExemplaireRepository exemplaireRepository
    ) {
        this.ouvrageRepository = ouvrageRepository;
        this.auteurRepository = auteurRepository;
        this.ecrireRepository = ecrireRepository;
        this.exemplaireRepository = exemplaireRepository;
    }

    public record ImportOuvragesRequest(List<ImportOuvrage> ouvrages) {}

    public record ImportOuvrage(
            String isbn,
            String titre,
            @JsonAlias("sous_titre") String sousTitre,
            String edition,
            @JsonAlias("annee_publication") Integer anneePublication,
            String langue,
            String editeur,
            String resume,
            String domaine,
            String classification,
            List<ImportAuteur> auteurs,
            List<ImportExemplaire> exemplaires,
            @JsonAlias("duree_emprunt_jours") Short dureeEmpruntJours,
            @JsonAlias({"couvertureUrl", "couverture_url"}) String couvertureUrl
    ) {
        public ImportOuvrage(
                String isbn,
                String titre,
                String sousTitre,
                String edition,
                Integer anneePublication,
                String langue,
                String editeur,
                String resume,
                String domaine,
                String classification,
                List<ImportAuteur> auteurs,
                List<ImportExemplaire> exemplaires
        ) {
            this(isbn, titre, sousTitre, edition, anneePublication, langue, editeur, resume,
                    domaine, classification, auteurs, exemplaires, null, null);
        }
    }

    public record ImportAuteur(
            @JsonAlias("nom_auteur") String nomAuteur,
            @JsonAlias("prenom_auteur") String prenomAuteur,
            String nationalite,
            @JsonAlias("date_naissance") LocalDate dateNaissance,
            @JsonAlias("date_deces") LocalDate dateDeces,
            String biographie,
            @JsonAlias("role_auteur") String roleAuteur
    ) {}

    public record ImportExemplaire(
            @JsonAlias("code_barres") String codeBarres,
            String etat,
            String rayon,
            @JsonAlias("date_acquisition") LocalDate dateAcquisition,
            @JsonAlias("prix_acquisition") BigDecimal prixAcquisition,
            @JsonAlias("statut_exemplaire") String statutExemplaire
    ) {}

    public record RapportImportation(
            int ouvragesImportes,
            int auteursCrees,
            int auteursReutilises,
            int exemplairesCrees,
            int elementsIgnores,
            List<String> erreurs
    ) {}

    public static class ImportValidationException extends RuntimeException {
        private final List<String> erreurs;

        public ImportValidationException(List<String> erreurs) {
            super("Le fichier contient " + erreurs.size() + " erreur(s) de validation.");
            this.erreurs = List.copyOf(erreurs);
        }

        public List<String> getErreurs() {
            return erreurs;
        }
    }

    @Transactional
    public RapportImportation importer(ImportOuvragesRequest request) {
        if (request == null || request.ouvrages() == null || request.ouvrages().isEmpty()) {
            throw new ImportValidationException(List.of("La propriété « ouvrages » doit contenir au moins un ouvrage."));
        }

        List<String> erreurs = valider(request.ouvrages());
        if (!erreurs.isEmpty()) {
            throw new ImportValidationException(erreurs);
        }

        Map<String, Auteur> auteursParNom = new HashMap<>();
        auteurRepository.findAll().stream()
                .sorted((a, b) -> Integer.compare(a.getId(), b.getId()))
                .forEach(auteur -> auteursParNom.putIfAbsent(cleAuteur(auteur.getPrenomAuteur(), auteur.getNomAuteur()), auteur));

        int auteursCrees = 0;
        int auteursReutilises = 0;
        int exemplairesCrees = 0;
        int elementsIgnores = 0;

        for (ImportOuvrage donnees : request.ouvrages()) {
            Ouvrage ouvrage = new Ouvrage();
            ouvrage.setIsbn(texteOptionnel(donnees.isbn()));
            ouvrage.setTitre(donnees.titre().trim());
            ouvrage.setSousTitre(texteOptionnel(donnees.sousTitre()));
            ouvrage.setEdition(texteOptionnel(donnees.edition()));
            ouvrage.setAnneePublication(donnees.anneePublication() == null
                    ? null : donnees.anneePublication().shortValue());
            ouvrage.setLangue(texteOptionnel(donnees.langue()));
            ouvrage.setEditeur(texteOptionnel(donnees.editeur()));
            ouvrage.setResume(texteOptionnel(donnees.resume()));
            ouvrage.setDomaine(texteOptionnel(donnees.domaine()));
            ouvrage.setClassification(texteOptionnel(donnees.classification()));
            ouvrage.setDureeEmpruntJours(donnees.dureeEmpruntJours());
            ouvrage.setCouvertureUrl(texteOptionnel(donnees.couvertureUrl()));
            Ouvrage ouvrageEnregistre = ouvrageRepository.save(ouvrage);

            Set<Integer> auteursLies = new HashSet<>();
            List<ImportAuteur> auteurs = donnees.auteurs() == null ? List.of() : donnees.auteurs();
            for (int index = 0; index < auteurs.size(); index++) {
                ImportAuteur donneesAuteur = auteurs.get(index);
                String cle = cleAuteur(donneesAuteur.prenomAuteur(), donneesAuteur.nomAuteur());
                Auteur auteur = auteursParNom.get(cle);
                if (auteur == null) {
                    auteur = creerAuteur(donneesAuteur);
                    auteur = auteurRepository.save(auteur);
                    auteursParNom.put(cle, auteur);
                    auteursCrees++;
                } else {
                    auteursReutilises++;
                }

                if (!auteursLies.add(auteur.getId())) {
                    elementsIgnores++;
                    continue;
                }

                Ecrire lien = new Ecrire();
                lien.setId(new EcrireId(ouvrageEnregistre.getId(), auteur.getId()));
                lien.setOuvrage(ouvrageEnregistre);
                lien.setAuteur(auteur);
                lien.setOrdreAuteur((short) (index + 1));
                lien.setRoleAuteur(roleAuteur(donneesAuteur.roleAuteur(), index));
                ecrireRepository.save(lien);
            }

            List<ImportExemplaire> exemplaires = donnees.exemplaires() == null
                    ? List.of() : donnees.exemplaires();
            for (ImportExemplaire donneesExemplaire : exemplaires) {
                Exemplaire exemplaire = new Exemplaire();
                exemplaire.setOuvrage(ouvrageEnregistre);
                exemplaire.setCodeBarres(donneesExemplaire.codeBarres().trim());
                exemplaire.setEtat(etatExemplaire(donneesExemplaire.etat()));
                exemplaire.setRayon(donneesExemplaire.rayon().trim());
                exemplaire.setDateAcquisition(donneesExemplaire.dateAcquisition());
                exemplaire.setPrixAcquisition(donneesExemplaire.prixAcquisition());
                exemplaire.setStatutExemplaire(statutExemplaire(donneesExemplaire.statutExemplaire()));
                exemplaireRepository.save(exemplaire);
                exemplairesCrees++;
            }
        }

        return new RapportImportation(
                request.ouvrages().size(),
                auteursCrees,
                auteursReutilises,
                exemplairesCrees,
                elementsIgnores,
                List.of()
        );
    }

    private List<String> valider(List<ImportOuvrage> ouvrages) {
        List<String> erreurs = new ArrayList<>();
        Set<String> isbnConnus = new HashSet<>();
        ouvrageRepository.findAllIsbns().stream().map(ImportOuvrageService::cleIsbn).forEach(isbnConnus::add);
        Set<String> codesBarresConnus = new HashSet<>();
        exemplaireRepository.findAllCodesBarres().stream()
                .map(ImportOuvrageService::cleCodeBarres)
                .forEach(codesBarresConnus::add);

        for (int index = 0; index < ouvrages.size(); index++) {
            ImportOuvrage ouvrage = ouvrages.get(index);
            String chemin = "ouvrages[" + index + "]";
            if (ouvrage == null) {
                erreurs.add(chemin + " : l'ouvrage ne peut pas être null.");
                continue;
            }

            requis(ouvrage.titre(), 200, chemin + ".titre", erreurs);
            longueur(ouvrage.isbn(), 17, chemin + ".isbn", erreurs);
            verifierLongueursOuvrage(ouvrage, chemin, erreurs);

            if (ouvrage.anneePublication() != null
                    && (ouvrage.anneePublication() < 1 || ouvrage.anneePublication() > Short.MAX_VALUE)) {
                erreurs.add(chemin + ".anneePublication : la valeur doit être comprise entre 1 et "
                        + Short.MAX_VALUE + ".");
            }
            if (ouvrage.dureeEmpruntJours() != null
                    && (ouvrage.dureeEmpruntJours() < 1 || ouvrage.dureeEmpruntJours() > 30)) {
                erreurs.add(chemin + ".dureeEmpruntJours : la valeur doit être comprise entre 1 et 30.");
            }

            if (ouvrage.isbn() != null && !ouvrage.isbn().isBlank()) {
                String cle = cleIsbn(ouvrage.isbn());
                if (!isbnConnus.add(cle)) {
                    erreurs.add(chemin + ".isbn : cet ISBN existe déjà dans la base ou dans le fichier.");
                }
            }

            List<ImportAuteur> auteurs = ouvrage.auteurs() == null ? List.of() : ouvrage.auteurs();
            for (int auteurIndex = 0; auteurIndex < auteurs.size(); auteurIndex++) {
                validerAuteur(auteurs.get(auteurIndex), chemin + ".auteurs[" + auteurIndex + "]", erreurs);
            }

            List<ImportExemplaire> exemplaires = ouvrage.exemplaires() == null
                    ? List.of() : ouvrage.exemplaires();
            for (int exemplaireIndex = 0; exemplaireIndex < exemplaires.size(); exemplaireIndex++) {
                ImportExemplaire exemplaire = exemplaires.get(exemplaireIndex);
                String cheminExemplaire = chemin + ".exemplaires[" + exemplaireIndex + "]";
                if (exemplaire == null) {
                    erreurs.add(cheminExemplaire + " : l'exemplaire ne peut pas être null.");
                    continue;
                }

                requis(exemplaire.codeBarres(), 30, cheminExemplaire + ".codeBarres", erreurs);
                requis(exemplaire.rayon(), 30, cheminExemplaire + ".rayon", erreurs);
                if (exemplaire.dateAcquisition() == null) {
                    erreurs.add(cheminExemplaire + ".dateAcquisition : la date est obligatoire.");
                }
                enumValide(exemplaire.etat(), EtatExemplaire.class, cheminExemplaire + ".etat", erreurs, true);
                enumValide(exemplaire.statutExemplaire(), StatutExemplaire.class,
                        cheminExemplaire + ".statutExemplaire", erreurs, false);
                if (exemplaire.prixAcquisition() != null
                        && (exemplaire.prixAcquisition().signum() < 0
                        || exemplaire.prixAcquisition().compareTo(MAX_PRICE) > 0
                        || exemplaire.prixAcquisition().scale() > 2)) {
                    erreurs.add(cheminExemplaire + ".prixAcquisition : le prix doit être positif ou nul "
                            + "et comporter au maximum deux décimales.");
                }

                if (exemplaire.codeBarres() != null && !exemplaire.codeBarres().isBlank()) {
                    String cle = cleCodeBarres(exemplaire.codeBarres());
                    if (!codesBarresConnus.add(cle)) {
                        erreurs.add(cheminExemplaire + ".codeBarres : ce code-barres existe déjà "
                                + "dans la base ou dans le fichier.");
                    }
                }
            }
        }
        return erreurs;
    }

    private void verifierLongueursOuvrage(ImportOuvrage ouvrage, String chemin, List<String> erreurs) {
        longueur(ouvrage.sousTitre(), 200, chemin + ".sousTitre", erreurs);
        longueur(ouvrage.edition(), 50, chemin + ".edition", erreurs);
        longueur(ouvrage.langue(), 30, chemin + ".langue", erreurs);
        longueur(ouvrage.editeur(), 100, chemin + ".editeur", erreurs);
        longueur(ouvrage.resume(), 2000, chemin + ".resume", erreurs);
        longueur(ouvrage.domaine(), 100, chemin + ".domaine", erreurs);
        longueur(ouvrage.classification(), 30, chemin + ".classification", erreurs);
    }

    private void validerAuteur(ImportAuteur auteur, String chemin, List<String> erreurs) {
        if (auteur == null) {
            erreurs.add(chemin + " : l'auteur ne peut pas être null.");
            return;
        }
        requis(auteur.nomAuteur(), 100, chemin + ".nomAuteur", erreurs);
        longueur(auteur.prenomAuteur(), 100, chemin + ".prenomAuteur", erreurs);
        longueur(auteur.nationalite(), 50, chemin + ".nationalite", erreurs);
        longueur(auteur.biographie(), 2000, chemin + ".biographie", erreurs);
        if (auteur.dateNaissance() != null && auteur.dateDeces() != null
                && auteur.dateDeces().isBefore(auteur.dateNaissance())) {
            erreurs.add(chemin + ".dateDeces : la date de décès précède la date de naissance.");
        }
        if (auteur.roleAuteur() != null && !auteur.roleAuteur().isBlank()
                && parseEnum(auteur.roleAuteur(), RoleAuteur.class) == null) {
            erreurs.add(chemin + ".roleAuteur : rôle inconnu.");
        }
    }

    private void enumValide(
            String valeur,
            Class<? extends Enum<?>> type,
            String chemin,
            List<String> erreurs,
            boolean obligatoire
    ) {
        if ((valeur == null || valeur.isBlank()) && obligatoire) {
            erreurs.add(chemin + " : la valeur est obligatoire.");
            return;
        }
        if (valeur != null && !valeur.isBlank()) {
            String normalisee = normaliserEnum(valeur);
            boolean valide = List.of(type.getEnumConstants()).stream()
                    .anyMatch(constante -> constante.name().equals(normalisee));
            if (!valide) {
                erreurs.add(chemin + " : valeur non autorisée.");
            } else if (type == StatutExemplaire.class
                    && (normalisee.equals(StatutExemplaire.EMPRUNTE.name())
                    || normalisee.equals(StatutExemplaire.RESERVE.name()))) {
                erreurs.add(chemin + " : EMPRUNTE et RESERVE nécessitent un emprunt ou une réservation "
                        + "que ce format n'importe pas.");
            }
        }
    }

    private void requis(String valeur, int max, String chemin, List<String> erreurs) {
        if (valeur == null || valeur.isBlank()) {
            erreurs.add(chemin + " : ce champ est obligatoire.");
        } else if (valeur.trim().length() > max) {
            erreurs.add(chemin + " : la longueur maximale est de " + max + " caractères.");
        }
    }

    private void longueur(String valeur, int max, String chemin, List<String> erreurs) {
        if (valeur != null && valeur.length() > max) {
            erreurs.add(chemin + " : la longueur maximale est de " + max + " caractères.");
        }
    }

    private Auteur creerAuteur(ImportAuteur donnees) {
        Auteur auteur = new Auteur();
        auteur.setNomAuteur(donnees.nomAuteur().trim());
        auteur.setPrenomAuteur(texteOptionnel(donnees.prenomAuteur()));
        auteur.setNationalite(texteOptionnel(donnees.nationalite()));
        auteur.setDateNaissance(donnees.dateNaissance());
        auteur.setDateDeces(donnees.dateDeces());
        auteur.setBiographie(texteOptionnel(donnees.biographie()));
        return auteur;
    }

    private RoleAuteur roleAuteur(String valeur, int index) {
        if (valeur == null || valeur.isBlank()) {
            return index == 0 ? RoleAuteur.AUTEUR : RoleAuteur.COAUTEUR;
        }
        return parseEnum(valeur, RoleAuteur.class);
    }

    private EtatExemplaire etatExemplaire(String valeur) {
        return parseEnum(valeur, EtatExemplaire.class);
    }

    private StatutExemplaire statutExemplaire(String valeur) {
        return valeur == null || valeur.isBlank()
                ? StatutExemplaire.DISPONIBLE
                : parseEnum(valeur, StatutExemplaire.class);
    }

    private static <E extends Enum<E>> E parseEnum(String valeur, Class<E> type) {
        String normalisee = normaliserEnum(valeur);
        for (E constante : type.getEnumConstants()) {
            if (constante.name().equals(normalisee)) {
                return constante;
            }
        }
        return null;
    }

    private static String normaliserEnum(String valeur) {
        String sansAccents = Normalizer.normalize(valeur.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
        return sansAccents.replaceAll("[\\s-]+", "_").toUpperCase(Locale.ROOT);
    }

    private static String texteOptionnel(String valeur) {
        return valeur == null || valeur.isBlank() ? null : valeur.trim();
    }

    private static String cleAuteur(String prenom, String nom) {
        return normaliserIdentite(prenom) + "|" + normaliserIdentite(nom);
    }

    private static String normaliserIdentite(String valeur) {
        if (valeur == null) return "";
        return Normalizer.normalize(valeur.trim().replaceAll("\\s+", " "), Normalizer.Form.NFKC)
                .toLowerCase(Locale.ROOT);
    }

    private static String cleIsbn(String isbn) {
        return isbn.replaceAll("[^A-Za-z0-9]", "").toUpperCase(Locale.ROOT);
    }

    private static String cleCodeBarres(String codeBarres) {
        return Normalizer.normalize(normaliserIdentite(codeBarres), Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "");
    }
}
