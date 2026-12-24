package com.example.demo.service;

import com.example.demo.entity.*;
import com.example.demo.repository.*;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

/**
 * Service pour générer des données de test réalistes pour la bibliothèque.
 * S'exécute au démarrage avec le profil "testdata".
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class TestDataGenerator {

    private final CategorieProfilRepository categorieRepository;
    private final AuteurRepository auteurRepository;
    private final OuvrageRepository ouvrageRepository;
    private final ExemplaireRepository exemplaireRepository;
    private final AdherentRepository adherentRepository;
    private final EmpruntRepository empruntRepository;
    private final ReservationRepository reservationRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final EcrireRepository ecrireRepository;
    private final PasswordEncoder passwordEncoder;

    // Données sources pour la génération
    private static final String[] DOMAINES = {
        "Informatique", "Mathématiques", "Physique", "Littérature", "Histoire",
        "Économie", "Droit", "Médecine", "Chimie", "Biologie",
        "Génie civil", "Architecture", "Psychologie", "Sociologie", "Philosophie",
        "Langues", "Arts", "Musique", "Géographie", "Science politique"
    };

    private static final String[] EDITEURS = {
        "Dunod", "Eyrolles", "Pearson", "Vuibert", "Ellipses",
        "ENI", "Gallimard", "Seuil", "Flammarion", "PUF",
        "Hachette", "Nathan", "Belin", "Masson", "Elsevier",
        "Springer", "Wiley", "McGraw-Hill", "Oxford", "Cambridge"
    };

    private static final String[] LANGUES = {
        "Français", "Anglais", "Espagnol", "Allemand", "Italien", "Arabe"
    };

    private static final String[] RAYONS = {
        "A", "B", "C", "D", "E", "F", "G", "H", "I", "J"
    };

    private static final String[] NOMS = {
        "Martin", "Bernard", "Dubois", "Thomas", "Robert", "Richard", "Petit", "Durand",
        "Leroy", "Moreau", "Simon", "Laurent", "Lefebvre", "Michel", "Garcia", "David",
        "Bertrand", "Roux", "Vincent", "Fournier", "Morel", "Girard", "Andre", "Lefevre",
        "Mercier", "Dupont", "Lambert", "Bonnet", "Francois", "Martinez", "Legrand", "Garnier",
        "Faure", "Rousseau", "Blanc", "Guerin", "Muller", "Henry", "Roussel", "Nicolas",
        "Perrin", "Morin", "Mathieu", "Clement", "Gauthier", "Dumont", "Lopez", "Fontaine",
        "Chevalier", "Robin", "Masson", "Sanchez", "Gerard", "Nguyen", "Boyer", "Denis",
        "Lemaire", "Duval", "Noel", "Antoine", "Marion", "Leblanc", "Gautier", "Jacquet",
        "Roy", "Picard", "Leclerc", "Renaud", "Marchand", "Rodriguez", "Vidal", "Meunier"
    };

    private static final String[] PRENOMS_HOMMES = {
        "Jean", "Pierre", "Michel", "Philippe", "Alain", "Jacques", "Louis", "Nicolas",
        "Francois", "Christophe", "Daniel", "Patrick", "Olivier", "Thierry", "Eric",
        "Stephane", "Laurent", "Benoit", "David", "Guillaume", "Alexandre", "Maxime",
        "Julien", "Thomas", "Antoine", "Kevin", "Mathieu", "Jérôme", "Sébastien", "Cyril"
    };

    private static final String[] PRENOMS_FEMMES = {
        "Marie", "Nathalie", "Isabelle", "Sophie", "Catherine", "Sylvie", "Christine",
        "Anne", "Sandrine", "Valérie", "Delphine", "Virginie", "Laurence", "Caroline",
        "Emilie", "Julie", "Charlotte", "Laura", "Claire", "Pauline", "Manon", "Léa",
        "Sarah", "Emma", "Chloé", "Inès", "Louise", "Alice", "Zoé", "Camille", "Jade"
    };

    private static final String[] TITRES_INFORMATIQUE = {
        "Architecture des systèmes distribués", "Algorithmes et structures de données",
        "Programmation fonctionnelle en Scala", "Intelligence artificielle : concepts et applications",
        "Sécurité informatique : principes et pratiques", "Bases de données : conception et optimisation",
        "Réseaux informatiques et protocoles", "Compilation et interprétation",
        "Systèmes d'exploitation modernes", "Développement web full-stack",
        "Cloud computing et DevOps", "Machine learning avec Python",
        "Blockchain et cryptomonnaies", "Réalité virtuelle et augmentée",
        "Internet des objets (IoT)", "Big Data et analyse de données",
        "Cybersécurité défensive", "Architecture micro-services",
        "Programmation concurrente", "Tests et qualité logicielle"
    };

    private static final String[] TITRES_MATHEMATIQUES = {
        "Analyse réelle et complexe", "Algèbre linéaire et géométrie",
        "Probabilités et statistiques", "Équations différentielles",
        "Théorie des nombres", "Topologie générale",
        "Analyse fonctionnelle", "Géométrie différentielle",
        "Calcul variationnel", "Mathématiques discrètes",
        "Logique mathématique", "Théorie des graphes",
        "Optimisation combinatoire", "Analyse numérique",
        "Systèmes dynamiques", "Théorie de la mesure",
        "Algèbre commutative", "Géométrie algébrique"
    };

    private static final String[] TITRES_PHYSIQUE = {
        "Mécanique quantique", "Électromagnétisme", "Thermodynamique statistique",
        "Relativité générale", "Physique des particules", "Optique ondulatoire",
        "Mécanique classique", "Physique du solide", "Physique nucléaire",
        "Astrophysique", "Cosmologie", "Physique des fluides",
        "Acoustique", "Physique des plasmas", "Matière condensée",
        "Supraconductivité", "Physique des lasers", "Biophysique"
    };

    private static final String[] TITRES_LITTERATURE = {
        "Les Misérables", "Madame Bovary", "Le Rouge et le Noir",
        "À la recherche du temps perdu", "L'Étranger", "Le Petit Prince",
        "Germinal", "Notre-Dame de Paris", "Les Frères Karamazov",
        "Guerre et Paix", "Crime et Châtiment", "Orgueil et Préjugés",
        "Jane Eyre", "Les Hauts de Hurlevent", "Moby Dick",
        "Don Quichotte", "La Divine Comédie", "L'Iliade", "L'Odyssée",
        "Hamlet", "Roméo et Juliette", "Macbeth", "Le Roi Lear",
        "Candide", "Micromégas", "Zadig", "L'Ingénu"
    };

    private static final String[] TITRES_HISTOIRE = {
        "Histoire de France", "Histoire de l'Europe", "Histoire du monde",
        "La Révolution française", "L'Empire romain", "Le Moyen Âge",
        "La Renaissance", "Les Lumières", "La Première Guerre mondiale",
        "La Seconde Guerre mondiale", "La Guerre froide", "Histoire de l'art",
        "Histoire des religions", "Histoire économique", "Histoire des sciences",
        "Civilisations anciennes", "Histoire de l'Amérique", "Histoire de l'Asie",
        "Histoire de l'Afrique", "Histoire du Proche-Orient"
    };

    private static final String[] TITRES_ECONOMIE = {
        "Microéconomie", "Macroéconomie", "Économie internationale",
        "Économie du développement", "Finance d'entreprise", "Marchés financiers",
        "Économie du travail", "Économie publique", "Économie industrielle",
        "Théorie des jeux", "Économétrie", "Histoire de la pensée économique",
        "Économie comportementale", "Économie de l'environnement",
        "Économie monétaire", "Banque et finance", "Économie de la santé",
        "Économie de l'éducation", "Croissance économique", "Commerce international"
    };

    private static final String[] TITRES_DROIT = {
        "Droit constitutionnel", "Droit civil", "Droit pénal",
        "Droit administratif", "Droit des affaires", "Droit du travail",
        "Droit international public", "Droit européen", "Droit fiscal",
        "Droit de la propriété intellectuelle", "Droit de la concurrence",
        "Procédure civile", "Procédure pénale", "Droit des contrats",
        "Droit de la responsabilité", "Droit des sociétés", "Droit bancaire",
        "Droit de la consommation", "Droit de l'environnement", "Histoire du droit"
    };

    private static final String[] TITRES_MEDECINE = {
        "Anatomie humaine", "Physiologie", "Biochimie médicale",
        "Pharmacologie", "Pathologie", "Microbiologie médicale",
        "Immunologie", "Génétique médicale", "Neurologie",
        "Cardiologie", "Pneumologie", "Gastro-entérologie",
        "Néphrologie", "Endocrinologie", "Hématologie",
        "Oncologie", "Psychiatrie", "Pédiatrie",
        "Gynécologie-obstétrique", "Médecine d'urgence"
    };

    private static final String[] TITRES_CHIMIE = {
        "Chimie générale", "Chimie organique", "Chimie inorganique",
        "Chimie analytique", "Chimie physique", "Biochimie",
        "Chimie des polymères", "Chimie verte", "Électrochimie",
        "Spectroscopie", "Chimie quantique", "Thermodynamique chimique",
        "Cinétique chimique", "Chimie des matériaux", "Catalyse",
        "Chimie supramoléculaire", "Chimie médicinale", "Chimie atmosphérique"
    };

    private static final String[] TITRES_BIOLOGIE = {
        "Biologie cellulaire", "Génétique", "Biologie moléculaire",
        "Écologie", "Évolution", "Physiologie végétale",
        "Physiologie animale", "Microbiologie", "Immunologie",
        "Neurosciences", "Biologie du développement", "Biotechnologies",
        "Génomique", "Protéomique", "Bioinformatique",
        "Biologie marine", "Botanique", "Zoologie",
        "Parasitologie", "Virologie"
    };

    // Auteurs célèbres par domaine
    private static final Map<String, String[][]> AUTEURS_PAR_DOMAINE = Map.of(
        "Informatique", new String[][]{
            {"Knuth", "Donald"}, {"Turing", "Alan"}, {"Dijkstra", "Edsger"},
            {"Hopper", "Grace"}, {"Liskov", "Barbara"}, {"Stallman", "Richard"},
            {"Torvalds", "Linus"}, {"Berners-Lee", "Tim"}, {"Codd", "Edgar"},
            {"Backus", "John"}, {"McCarthy", "John"}, {"Minsky", "Marvin"}
        },
        "Mathématiques", new String[][]{
            {"Euler", "Leonhard"}, {"Gauss", "Carl Friedrich"}, {"Riemann", "Bernhard"},
            {"Poincaré", "Henri"}, {"Hilbert", "David"}, {"Noether", "Emmy"},
            {"Grothendieck", "Alexander"}, {"Wiles", "Andrew"}, {"Tao", "Terence"},
            {"Perelman", "Grigori"}, {"Langlands", "Robert"}, {"Serre", "Jean-Pierre"}
        },
        "Physique", new String[][]{
            {"Einstein", "Albert"}, {"Feynman", "Richard"}, {"Hawking", "Stephen"},
            {"Curie", "Marie"}, {"Bohr", "Niels"}, {"Heisenberg", "Werner"},
            {"Schrödinger", "Erwin"}, {"Dirac", "Paul"}, {"Fermi", "Enrico"},
            {"Maxwell", "James Clerk"}, {"Planck", "Max"}, {"Newton", "Isaac"}
        },
        "Littérature", new String[][]{
            {"Hugo", "Victor"}, {"Flaubert", "Gustave"}, {"Proust", "Marcel"},
            {"Camus", "Albert"}, {"Saint-Exupéry", "Antoine de"}, {"Zola", "Émile"},
            {"Balzac", "Honoré de"}, {"Maupassant", "Guy de"}, {"Sand", "George"},
            {"Rousseau", "Jean-Jacques"}, {"Voltaire", ""}, {"Diderot", "Denis"}
        },
        "Histoire", new String[][]{
            {"Braudel", "Fernand"}, {"Bloch", "Marc"}, {"Febvre", "Lucien"},
            {"Duby", "Georges"}, {"Le Goff", "Jacques"}, {"Furet", "François"},
            {"Nora", "Pierre"}, {"Chaunu", "Pierre"}, {"Goubert", "Pierre"},
            {"Hobsbawm", "Eric"}, {"Thompson", "E.P."}, {"Braudel", "Fernand"}
        },
        "Économie", new String[][]{
            {"Smith", "Adam"}, {"Keynes", "John Maynard"}, {"Friedman", "Milton"},
            {"Hayek", "Friedrich"}, {"Marx", "Karl"}, {"Ricardo", "David"},
            {"Marshall", "Alfred"}, {"Schumpeter", "Joseph"}, {"Sen", "Amartya"},
            {"Stiglitz", "Joseph"}, {"Krugman", "Paul"}, {"Piketty", "Thomas"}
        },
        "Droit", new String[][]{
            {"Carbonnier", "Jean"}, {"Cornu", "Gérard"}, {"Malaurie", "Philippe"},
            {"Aynès", "Philippe"}, {"Ghestin", "Jacques"}, {"Bourdon", "Yves"},
            {"Jourdain", "André"}, {"Terré", "François"}, {"Simler", "Philippe"},
            {"Leveneur", "Francis"}, {"Pau", "Brigitte"}, {"Fénelon", "Olivier"}
        },
        "Médecine", new String[][]{
            {"Charcot", "Jean-Martin"}, {"Pasteur", "Louis"}, {"Koch", "Robert"},
            {"Laennec", "René"}, {"Bernard", "Claude"}, {"Magendie", "François"},
            {"Claude", "Bernard"}, {"Roux", "Pierre Paul"}, {"Yersin", "Alexandre"},
            {"Calmette", "Albert"}, {"Guérin", "Camille"}, {"Laveran", "Alphonse"}
        },
        "Chimie", new String[][]{
            {"Lavoisier", "Antoine"}, {"Curie", "Marie"}, {"Mendeleev", "Dmitri"},
            {"Pasteur", "Louis"}, {"Bohr", "Niels"}, {"Pauling", "Linus"},
            {"Woodward", "Robert"}, {"Hoffmann", "Roald"}, {"Fukui", "Kenichi"},
            {"Sharpless", "Barry"}, {"Grubbs", "Robert"}, {"Chauvin", "Yves"}
        },
        "Biologie", new String[][]{
            {"Darwin", "Charles"}, {"Mendel", "Gregor"}, {"Watson", "James"},
            {"Crick", "Francis"}, {"Franklin", "Rosalind"}, {"Monod", "Jacques"},
            {"Jacob", "François"}, {"Lwoff", "André"}, {"Nüsslein-Volhard", "Christian"},
            {"Wieschaus", "Eric"}, {"Sulston", "John"}, {"Horvitz", "Robert"}
        }
    );

    // Titres par domaine
    private static final Map<String, String[]> TITRES_PAR_DOMAINE = Map.of(
        "Informatique", TITRES_INFORMATIQUE,
        "Mathématiques", TITRES_MATHEMATIQUES,
        "Physique", TITRES_PHYSIQUE,
        "Littérature", TITRES_LITTERATURE,
        "Histoire", TITRES_HISTOIRE,
        "Économie", TITRES_ECONOMIE,
        "Droit", TITRES_DROIT,
        "Médecine", TITRES_MEDECINE,
        "Chimie", TITRES_CHIMIE,
        "Biologie", TITRES_BIOLOGIE
    );

    /**
     * Génère toutes les données de test.
     * Idempotent : peut être appelé plusieurs fois sans créer de doublons.
     */
    @Transactional
    public void generate() {
        log.info("=== Début de la génération des données de test ===");

        // 1. Catégories (vérifier existence)
        ensureCategories();
        List<CategorieProfil> categories = categorieRepository.findAll();
        log.info("Catégories : {}", categories.size());

        // 2. Auteurs (20+)
        List<Auteur> auteurs = ensureAuteurs();
        log.info("Auteurs : {}", auteurs.size());

        // 3. Ouvrages (50+)
        List<Ouvrage> ouvrages = ensureOuvrages(auteurs);
        log.info("Ouvrages : {}", ouvrages.size());
        ensureLiensAuteurs(ouvrages, auteurs);
        log.info("Liens auteur-ouvrage : {}", ecrireRepository.count());

        // 4. Exemplaires (100+)
        List<Exemplaire> exemplaires = ensureExemplaires(ouvrages);
        log.info("Exemplaires : {}", exemplaires.size());

        // 5. Adhérents (50+)
        List<Adherent> adherents = ensureAdherents(categories);
        log.info("Adhérents : {}", adherents.size());

        // 6. Emprunts (actifs, retournés, en retard)
        ensureEmprunts(adherents, exemplaires);
        log.info("Emprunts : {}", empruntRepository.count());

        // 7. Réservations (divers états)
        ensureReservations(adherents, ouvrages, exemplaires);
        log.info("Réservations : {}", reservationRepository.count());

        // 8. Comptes personnel (admin, bibliothécaires)
        ensureComptesPersonnel();
        log.info("Comptes personnel : {}", utilisateurRepository.count());

        log.info("=== Génération des données de test terminée ===");
    }

    // ========== MÉTHODES PRIVÉES ==========

    private void ensureCategories() {
        // Les catégories sont créées par la migration V2, on vérifie juste
        if (categorieRepository.count() == 0) {
            CategorieProfil etudiant = new CategorieProfil();
            etudiant.setNomCategorie("Étudiant");
            etudiant.setDescription("Étudiants inscrits");
            etudiant.setQuotaEmprunt((short) 3);
            etudiant.setDureeEmpruntJours((short) 15);
            etudiant.setStatutCategorie(StatutCategorie.ACTIVE);

            CategorieProfil enseignant = new CategorieProfil();
            enseignant.setNomCategorie("Enseignant");
            enseignant.setDescription("Enseignants et chercheurs");
            enseignant.setQuotaEmprunt((short) 10);
            enseignant.setDureeEmpruntJours((short) 30);
            enseignant.setStatutCategorie(StatutCategorie.ACTIVE);

            CategorieProfil personnel = new CategorieProfil();
            personnel.setNomCategorie("Personnel");
            personnel.setDescription("Personnel administratif");
            personnel.setQuotaEmprunt((short) 5);
            personnel.setDureeEmpruntJours((short) 21);
            personnel.setStatutCategorie(StatutCategorie.ACTIVE);

            categorieRepository.saveAll(List.of(etudiant, enseignant, personnel));
        }
    }

    private List<Auteur> ensureAuteurs() {
        List<Auteur> existing = auteurRepository.findAll();
        if (existing.size() >= 20) {
            return existing;
        }

        List<Auteur> auteurs = new ArrayList<>(existing);
        Set<String> existingKeys = existing.stream()
                .map(a -> a.getNomAuteur().toLowerCase() + "|" + (a.getPrenomAuteur() != null ? a.getPrenomAuteur().toLowerCase() : ""))
                .collect(Collectors.toSet());

        Random random = new Random(42); // Seed fixe pour reproductibilité

        for (Map.Entry<String, String[][]> entry : AUTEURS_PAR_DOMAINE.entrySet()) {
            String[][] auteurData = entry.getValue();
            for (String[] data : auteurData) {
                String nom = data[0];
                String prenom = data.length > 1 && !data[1].isEmpty() ? data[1] : null;
                String key = nom.toLowerCase() + "|" + (prenom != null ? prenom.toLowerCase() : "");

                if (existingKeys.contains(key)) continue;

                Auteur auteur = new Auteur();
                auteur.setNomAuteur(nom);
                auteur.setPrenomAuteur(prenom);
                auteur.setNationalite(randomNationalite(random));
                auteur.setDateNaissance(randomDateNaissance(random));
                auteur.setDateDeces(random.nextBoolean() ? randomDateDeces(random, auteur.getDateNaissance()) : null);
                auteur.setBiographie(generateBiographie(nom, prenom, entry.getKey()));

                auteurs.add(auteur);
                existingKeys.add(key);
            }
        }

        // Ajouter quelques auteurs supplémentaires si nécessaire
        while (auteurs.size() < 25) {
            String nom = NOMS[random.nextInt(NOMS.length)];
            String prenom = random.nextBoolean() ? PRENOMS_HOMMES[random.nextInt(PRENOMS_HOMMES.length)]
                    : PRENOMS_FEMMES[random.nextInt(PRENOMS_FEMMES.length)];
            String key = nom.toLowerCase() + "|" + prenom.toLowerCase();
            if (existingKeys.contains(key)) continue;

            Auteur auteur = new Auteur();
            auteur.setNomAuteur(nom);
            auteur.setPrenomAuteur(prenom);
            auteur.setNationalite(randomNationalite(random));
            auteur.setDateNaissance(randomDateNaissance(random));
            auteur.setDateDeces(random.nextBoolean() ? randomDateDeces(random, auteur.getDateNaissance()) : null);
            auteur.setBiographie("Biographie de " + prenom + " " + nom);

            auteurs.add(auteur);
            existingKeys.add(key);
        }

        return auteurRepository.saveAll(auteurs);
    }

    private void ensureLiensAuteurs(List<Ouvrage> ouvrages, List<Auteur> auteurs) {
        if (auteurs.isEmpty() || ouvrages.isEmpty()) {
            return;
        }
        Random random = new Random(2024);
        List<Ecrire> liensExistants = ecrireRepository.findAll();
        List<Ecrire> liens = new ArrayList<>();
        Set<Integer> ouvragesAvecAuteur = liensExistants.stream()
                .map(lien -> lien.getOuvrage().getId())
                .collect(Collectors.toSet());
        Set<String> dejaLie = liensExistants.stream()
                .map(lien -> lien.getOuvrage().getId() + ":" + lien.getAuteur().getId())
                .collect(Collectors.toSet());

        for (Ouvrage ouvrage : ouvrages) {
            if (ouvragesAvecAuteur.contains(ouvrage.getId())) {
                continue;
            }
            int nombreAuteurs = 1 + random.nextInt(2);
            Set<Integer> selection = new HashSet<>();
            while (selection.size() < nombreAuteurs) {
                selection.add(random.nextInt(auteurs.size()));
            }

            short ordre = 1;
            for (Integer index : selection) {
                Auteur auteur = auteurs.get(index);
                String cle = ouvrage.getId() + ":" + auteur.getId();
                if (!dejaLie.add(cle)) {
                    continue;
                }
                Ecrire lien = new Ecrire();
                lien.setId(new EcrireId(ouvrage.getId(), auteur.getId()));
                lien.setOuvrage(ouvrage);
                lien.setAuteur(auteur);
                lien.setOrdreAuteur(ordre++);
                lien.setRoleAuteur(RoleAuteur.AUTEUR);
                liens.add(lien);
            }
        }
        if (!liens.isEmpty()) {
            ecrireRepository.saveAll(liens);
        }
    }

    private List<Ouvrage> ensureOuvrages(List<Auteur> auteurs) {
        List<Ouvrage> existing = ouvrageRepository.findAll();
        if (existing.size() >= 50) {
            return existing;
        }

        List<Ouvrage> ouvrages = new ArrayList<>(existing);
        Set<String> existingIsbns = existing.stream()
                .filter(o -> o.getIsbn() != null && !o.getIsbn().isBlank())
                .map(Ouvrage::getIsbn)
                .collect(Collectors.toSet());

        Random random = new Random(42);
        long isbnCounter = 978210000000L;

        // Pour chaque domaine, créer plusieurs ouvrages
        for (String domaine : DOMAINES) {
            String[] titres = TITRES_PAR_DOMAINE.getOrDefault(domaine, new String[]{"Ouvrage " + domaine});
            String[] editeurs = EDITEURS;

            // Auteurs de ce domaine
            List<Auteur> auteursDomaine = auteurs.stream()
                    .filter(a -> {
                        String bio = a.getBiographie() != null ? a.getBiographie().toLowerCase() : "";
                        return bio.contains(domaine.toLowerCase()) || random.nextDouble() < 0.3;
                    })
                    .collect(Collectors.toList());
            if (auteursDomaine.isEmpty()) auteursDomaine = auteurs;

            int nbOuvrages = 5 + random.nextInt(4); // 5-8 par domaine

            for (int i = 0; i < nbOuvrages && ouvrages.size() < 60; i++) {
                String titre = titres[i % titres.length] + (i >= titres.length ? " " + (i / titres.length + 1) : "");
                String isbn = generateIsbn(isbnCounter++);
                if (existingIsbns.contains(isbn)) continue;

                Ouvrage ouvrage = new Ouvrage();
                ouvrage.setIsbn(isbn);
                ouvrage.setTitre(titre);
                ouvrage.setSousTitre(random.nextBoolean() ? "Approfondissement et applications" : null);
                ouvrage.setEdition(String.valueOf(1 + random.nextInt(5)));
                ouvrage.setAnneePublication((short) (1980 + random.nextInt(45)));
                ouvrage.setLangue(LANGUES[random.nextInt(LANGUES.length)]);
                ouvrage.setEditeur(editeurs[random.nextInt(editeurs.length)]);
                ouvrage.setResume(generateResume(titre, domaine));
                ouvrage.setDomaine(domaine);
                ouvrage.setClassification(generateClassification(domaine));
                ouvrage.setCouvertureUrl(null); // Pas de couverture pour les tests
                ouvrage.setDureeEmpruntJours((short) (i % 4 == 0 ? 2 : i % 4 == 1 ? 7 : i % 4 == 2 ? 15 : 30));

                ouvrages.add(ouvrage);
                existingIsbns.add(isbn);
            }
        }

        while (ouvrages.size() < 60) {
            String domaine = DOMAINES[(ouvrages.size() - existing.size()) % DOMAINES.length];
            String isbn = generateIsbn(isbnCounter++);
            if (existingIsbns.contains(isbn)) continue;
            Ouvrage ouvrage = new Ouvrage();
            ouvrage.setIsbn(isbn);
            ouvrage.setTitre("Ouvrage de démonstration " + (ouvrages.size() + 1));
            ouvrage.setEdition("1");
            ouvrage.setAnneePublication((short) (2000 + random.nextInt(26)));
            ouvrage.setLangue("Français");
            ouvrage.setEditeur("Éditions BIBU");
            ouvrage.setResume("Ouvrage de test pour vérifier le catalogue, les réservations et les emprunts.");
            ouvrage.setDomaine(domaine);
            ouvrage.setClassification("TEST-" + String.format("%02d", ouvrages.size() + 1));
            ouvrage.setDureeEmpruntJours((short) (new short[]{2, 7, 15, 30}[ouvrages.size() % 4]));
            ouvrages.add(ouvrage);
            existingIsbns.add(isbn);
        }

        // Sauvegarder d'abord les ouvrages pour avoir les IDs
        ouvrages = ouvrageRepository.saveAll(ouvrages);

        // Associer les auteurs (table ecrire)
        // Note: On utilise JdbcClient pour la table de liaison ecrire
        // Pour simplifier, on ne gère pas la table ecrire ici (données de démo)
        // En production, il faudrait utiliser EcrireRepository

        return ouvrages;
    }

    private List<Exemplaire> ensureExemplaires(List<Ouvrage> ouvrages) {
        List<Exemplaire> existing = exemplaireRepository.findAll();
        if (existing.size() >= 100) {
            return existing;
        }

        List<Exemplaire> exemplaires = new ArrayList<>(existing);
        Set<String> existingCodes = existing.stream()
                .map(Exemplaire::getCodeBarres)
                .collect(Collectors.toSet());

        Random random = new Random(42);
        int codeCounter = 100000;

        EtatExemplaire[] etats = EtatExemplaire.values();

        // Pour chaque ouvrage, créer 1 à 4 exemplaires
        for (Ouvrage ouvrage : ouvrages) {
            int nbExemplaires = 1 + random.nextInt(4); // 1-4 exemplaires par ouvrage

            for (int i = 0; i < nbExemplaires && exemplaires.size() < 150; i++) {
                String codeBarres = "EX-" + String.format("%06d", codeCounter++);
                if (existingCodes.contains(codeBarres)) continue;

                Exemplaire ex = new Exemplaire();
                ex.setOuvrage(ouvrage);
                ex.setCodeBarres(codeBarres);
                ex.setEtat(etats[random.nextInt(etats.length)]);
                ex.setRayon(RAYONS[random.nextInt(RAYONS.length)] + "-" + (random.nextInt(20) + 1));
                ex.setDateAcquisition(LocalDate.of(2010 + random.nextInt(15), 1 + random.nextInt(12), 1 + random.nextInt(28)));
                ex.setPrixAcquisition(BigDecimal.valueOf(20 + random.nextDouble() * 80).setScale(2, RoundingMode.HALF_UP));

                // Distribution des statuts : 50% dispo, 20% emprunté, 10% réservé, 5% perdu, 5% retiré, 10% autres
                double r = random.nextDouble();
                if (r < 0.50) ex.setStatutExemplaire(StatutExemplaire.DISPONIBLE);
                else if (r < 0.70) ex.setStatutExemplaire(StatutExemplaire.EMPRUNTE);
                else if (r < 0.80) ex.setStatutExemplaire(StatutExemplaire.RESERVE);
                else if (r < 0.85) ex.setStatutExemplaire(StatutExemplaire.PERDU);
                else if (r < 0.90) ex.setStatutExemplaire(StatutExemplaire.RETIRE);
                else ex.setStatutExemplaire(StatutExemplaire.DISPONIBLE);

                exemplaires.add(ex);
                existingCodes.add(codeBarres);
            }
        }

        return exemplaireRepository.saveAll(exemplaires);
    }

    private List<Adherent> ensureAdherents(List<CategorieProfil> categories) {
        List<Adherent> existing = adherentRepository.findAll();
        if (existing.size() >= 50) {
            return existing;
        }

        List<Adherent> adherents = new ArrayList<>(existing);
        Set<String> existingNumeros = existing.stream()
                .map(Adherent::getNumeroInscription)
                .collect(Collectors.toSet());
        Set<String> existingEmails = existing.stream()
                .filter(a -> a.getEmail() != null)
                .map(Adherent::getEmail)
                .collect(Collectors.toSet());

        Random random = new Random(42);
        int numeroCounter = 20240000;

        CategorieProfil etudiantCat = categories.stream().filter(c -> "Étudiant".equals(c.getNomCategorie())).findFirst().orElse(categories.get(0));
        CategorieProfil enseignantCat = categories.stream().filter(c -> "Enseignant".equals(c.getNomCategorie())).findFirst().orElse(categories.get(0));
        CategorieProfil personnelCat = categories.stream().filter(c -> "Personnel".equals(c.getNomCategorie())).findFirst().orElse(categories.get(0));

        // Répartition : 60% étudiants, 20% enseignants, 20% personnel
        int nbEtudiants = 30;
        int nbEnseignants = 10;
        int nbPersonnel = 10;

        // Étudiants
        for (int i = 0; i < nbEtudiants && adherents.size() < 55; i++) {
            String nom = NOMS[random.nextInt(NOMS.length)];
            String prenom = random.nextBoolean() ? PRENOMS_HOMMES[random.nextInt(PRENOMS_HOMMES.length)]
                    : PRENOMS_FEMMES[random.nextInt(PRENOMS_FEMMES.length)];
            String email = (prenom.toLowerCase() + "." + nom.toLowerCase() + i + "@etudiant.univ.fr")
                    .replace("é", "e").replace("è", "e").replace("à", "a").replace("ô", "o");
            if (existingEmails.contains(email)) continue;

            String numero = "ETU" + String.format("%05d", numeroCounter++);
            if (existingNumeros.contains(numero)) continue;

            Adherent a = new Adherent();
            a.setCategorie(etudiantCat);
            a.setNom(nom);
            a.setPrenom(prenom);
            a.setNumeroInscription(numero);
            a.setEmail(email);
            a.setTelephone(generatePhone(random));
            a.setAdresse(generateAdresse(random));
            a.setDateNaissance(LocalDate.of(1995 + random.nextInt(10), 1 + random.nextInt(12), 1 + random.nextInt(28)));
            a.setDateInscription(LocalDate.of(2020 + random.nextInt(5), 1 + random.nextInt(12), 1 + random.nextInt(28)));
            a.setStatutAdherent(random.nextDouble() < 0.95 ? StatutAdherent.ACTIF : StatutAdherent.SUSPENDU);

            adherents.add(a);
            existingNumeros.add(numero);
            existingEmails.add(email);
        }

        // Enseignants
        for (int i = 0; i < nbEnseignants && adherents.size() < 55; i++) {
            String nom = NOMS[random.nextInt(NOMS.length)];
            String prenom = random.nextBoolean() ? PRENOMS_HOMMES[random.nextInt(PRENOMS_HOMMES.length)]
                    : PRENOMS_FEMMES[random.nextInt(PRENOMS_FEMMES.length)];
            String email = (prenom.toLowerCase() + "." + nom.toLowerCase() + "@univ.fr")
                    .replace("é", "e").replace("è", "e").replace("à", "a").replace("ô", "o");
            if (existingEmails.contains(email)) continue;

            String numero = "ENS" + String.format("%05d", numeroCounter++);
            if (existingNumeros.contains(numero)) continue;

            Adherent a = new Adherent();
            a.setCategorie(enseignantCat);
            a.setNom(nom);
            a.setPrenom(prenom);
            a.setNumeroInscription(numero);
            a.setEmail(email);
            a.setTelephone(generatePhone(random));
            a.setAdresse(generateAdresse(random));
            a.setDateNaissance(LocalDate.of(1960 + random.nextInt(30), 1 + random.nextInt(12), 1 + random.nextInt(28)));
            a.setDateInscription(LocalDate.of(2000 + random.nextInt(20), 1 + random.nextInt(12), 1 + random.nextInt(28)));
            a.setStatutAdherent(StatutAdherent.ACTIF);

            adherents.add(a);
            existingNumeros.add(numero);
            existingEmails.add(email);
        }

        // Personnel
        for (int i = 0; i < nbPersonnel && adherents.size() < 55; i++) {
            String nom = NOMS[random.nextInt(NOMS.length)];
            String prenom = random.nextBoolean() ? PRENOMS_HOMMES[random.nextInt(PRENOMS_HOMMES.length)]
                    : PRENOMS_FEMMES[random.nextInt(PRENOMS_FEMMES.length)];
            String email = (prenom.toLowerCase() + "." + nom.toLowerCase() + "@admin.univ.fr")
                    .replace("é", "e").replace("è", "e").replace("à", "a").replace("ô", "o");
            if (existingEmails.contains(email)) continue;

            String numero = "PER" + String.format("%05d", numeroCounter++);
            if (existingNumeros.contains(numero)) continue;

            Adherent a = new Adherent();
            a.setCategorie(personnelCat);
            a.setNom(nom);
            a.setPrenom(prenom);
            a.setNumeroInscription(numero);
            a.setEmail(email);
            a.setTelephone(generatePhone(random));
            a.setAdresse(generateAdresse(random));
            a.setDateNaissance(LocalDate.of(1970 + random.nextInt(30), 1 + random.nextInt(12), 1 + random.nextInt(28)));
            a.setDateInscription(LocalDate.of(2010 + random.nextInt(15), 1 + random.nextInt(12), 1 + random.nextInt(28)));
            a.setStatutAdherent(StatutAdherent.ACTIF);

            adherents.add(a);
            existingNumeros.add(numero);
            existingEmails.add(email);
        }

        return adherentRepository.saveAll(adherents);
    }

    private void ensureEmprunts(List<Adherent> adherents, List<Exemplaire> exemplaires) {
        long existingCount = empruntRepository.count();
        if (existingCount >= 30) {
            return;
        }

        Random random = new Random(42);
        List<Exemplaire> dispoExemplaires = exemplaires.stream()
                .filter(e -> e.getStatutExemplaire() == StatutExemplaire.DISPONIBLE && e.getEtat() != EtatExemplaire.DETERIORE)
                .collect(Collectors.toList());

        // 1. Créer des emprunts en cours (certains en retard)
        int nbEmpruntsEnCours = 25;
        for (int i = 0; i < nbEmpruntsEnCours && !dispoExemplaires.isEmpty(); i++) {
            Adherent adherent = adherents.get(random.nextInt(adherents.size()));
            if (adherent.getStatutAdherent() != StatutAdherent.ACTIF) continue;

            // Vérifier quota
            long actifs = empruntRepository.countByAdherentIdAndStatutEmprunt(adherent.getId(), StatutEmprunt.EN_COURS);
            if (actifs >= adherent.getCategorie().getQuotaEmprunt()) continue;

            Exemplaire exemplaire = dispoExemplaires.remove(random.nextInt(dispoExemplaires.size()));

            // Date d'emprunt : entre 30 jours avant et aujourd'hui
            LocalDateTime dateEmprunt = LocalDateTime.now().minusDays(random.nextInt(30));
            // Retour prévu : selon la durée de la catégorie
            Short dureeOuvrage = exemplaire.getOuvrage().getDureeEmpruntJours();
            int duree = dureeOuvrage != null ? dureeOuvrage : adherent.getCategorie().getDureeEmpruntJours();
            LocalDateTime dateRetourPrevue = dateEmprunt.plusDays(duree);

            Emprunt emprunt = new Emprunt();
            emprunt.setAdherent(adherent);
            emprunt.setExemplaire(exemplaire);
            emprunt.setDateEmprunt(dateEmprunt);
            emprunt.setDateRetourPrevue(dateRetourPrevue);
            emprunt.setStatutEmprunt(StatutEmprunt.EN_COURS);
            emprunt.setNombreRenouvellements((byte) random.nextInt(3));

            // Marquer exemplaire comme emprunté
            exemplaire.setStatutExemplaire(StatutExemplaire.EMPRUNTE);

            empruntRepository.save(emprunt);
        }

        // 2. Créer des emprunts retournés (historique)
        int nbEmpruntsRetournes = 20;
        List<Exemplaire> allExemplaires = new ArrayList<>(exemplaires);
        for (int i = 0; i < nbEmpruntsRetournes; i++) {
            Adherent adherent = adherents.get(random.nextInt(adherents.size()));
            Exemplaire exemplaire = allExemplaires.get(random.nextInt(allExemplaires.size()));

            LocalDateTime dateEmprunt = LocalDateTime.now().minusDays(30 + random.nextInt(180));
            Short dureeOuvrage = exemplaire.getOuvrage().getDureeEmpruntJours();
            int duree = dureeOuvrage != null ? dureeOuvrage : adherent.getCategorie().getDureeEmpruntJours();
            LocalDateTime dateRetourPrevue = dateEmprunt.plusDays(duree);
            // Retour effectif : avant ou après la date prévue
            boolean enRetard = random.nextDouble() < 0.3;
            LocalDateTime dateRetourEffective = enRetard
                    ? dateRetourPrevue.plusDays(1 + random.nextInt(30))
                    : dateRetourPrevue.minusDays(random.nextInt((int) ChronoUnit.DAYS.between(dateEmprunt, dateRetourPrevue)));

            Emprunt emprunt = new Emprunt();
            emprunt.setAdherent(adherent);
            emprunt.setExemplaire(exemplaire);
            emprunt.setDateEmprunt(dateEmprunt);
            emprunt.setDateRetourPrevue(dateRetourPrevue);
            emprunt.setDateRetourEffective(dateRetourEffective);
            emprunt.setStatutEmprunt(StatutEmprunt.RETOURNE);
            emprunt.setNombreRenouvellements((byte) random.nextInt(3));

            empruntRepository.save(emprunt);
        }

        // 3. Créer quelques emprunts perdus
        int nbEmpruntsPerdu = 3;
        for (int i = 0; i < nbEmpruntsPerdu && !dispoExemplaires.isEmpty(); i++) {
            Adherent adherent = adherents.get(random.nextInt(adherents.size()));
            Exemplaire exemplaire = dispoExemplaires.remove(random.nextInt(dispoExemplaires.size()));

            LocalDateTime dateEmprunt = LocalDateTime.now().minusDays(60 + random.nextInt(60));
            LocalDateTime dateRetourPrevue = dateEmprunt.plusDays(adherent.getCategorie().getDureeEmpruntJours());

            Emprunt emprunt = new Emprunt();
            emprunt.setAdherent(adherent);
            emprunt.setExemplaire(exemplaire);
            emprunt.setDateEmprunt(dateEmprunt);
            emprunt.setDateRetourPrevue(dateRetourPrevue);
            emprunt.setStatutEmprunt(StatutEmprunt.PERDU);

            exemplaire.setStatutExemplaire(StatutExemplaire.PERDU);

            empruntRepository.save(emprunt);
        }

        exemplaireRepository.saveAll(exemplaires);
    }

    private void ensureReservations(List<Adherent> adherents, List<Ouvrage> ouvrages, List<Exemplaire> exemplaires) {
        long existingCount = reservationRepository.count();
        // Increase threshold to allow more reservations
        if (existingCount >= 100) {
            return;
        }

        Random random = new Random(42);
        List<Exemplaire> dispoExemplaires = exemplaires.stream()
                .filter(e -> e.getStatutExemplaire() == StatutExemplaire.DISPONIBLE && e.getEtat() != EtatExemplaire.DETERIORE)
                .collect(Collectors.toList());
        List<Exemplaire> reserveExemplaires = exemplaires.stream()
                .filter(e -> e.getStatutExemplaire() == StatutExemplaire.RESERVE)
                .collect(Collectors.toList());

        LocalDateTime now = LocalDateTime.now();

        // 1. Réservations EN_ATTENTE (file d'attente) - plus de réservations
        int nbEnAttente = 50;
        for (int i = 0; i < nbEnAttente; i++) {
            Adherent adherent = adherents.get(random.nextInt(adherents.size()));
            if (adherent.getStatutAdherent() != StatutAdherent.ACTIF) continue;

            Ouvrage ouvrage = ouvrages.get(random.nextInt(ouvrages.size()));

            // Vérifier si déjà une résa active pour cet adhérent/ouvrage
            if (reservationRepository.existsByAdherentIdAndOuvrageIdAndStatutReservationIn(
                    adherent.getId(), ouvrage.getId(),
                    List.of(StatutReservation.EN_ATTENTE, StatutReservation.DISPONIBLE))) {
                continue;
            }

            Reservation r = new Reservation();
            r.setAdherent(adherent);
            r.setOuvrage(ouvrage);
            r.setDateReservation(now.minusDays(random.nextInt(30)));
            r.setStatutReservation(StatutReservation.EN_ATTENTE);

            reservationRepository.save(r);
        }

        // 2. Réservations DISPONIBLE (exemplaire mis à disposition, 48h pour retirer)
        int nbDisponible = 25;
        for (int i = 0; i < nbDisponible && !dispoExemplaires.isEmpty(); i++) {
            Adherent adherent = adherents.get(random.nextInt(adherents.size()));
            if (adherent.getStatutAdherent() != StatutAdherent.ACTIF) continue;

            // Prendre un exemplaire disponible au hasard, et utiliser SON ouvrage
            Exemplaire exemplaire = dispoExemplaires.remove(random.nextInt(dispoExemplaires.size()));
            Ouvrage ouvrage = exemplaire.getOuvrage();

            if (reservationRepository.existsByAdherentIdAndOuvrageIdAndStatutReservationIn(
                    adherent.getId(), ouvrage.getId(),
                    List.of(StatutReservation.EN_ATTENTE, StatutReservation.DISPONIBLE))) {
                continue;
            }

            LocalDateTime dateMise = now.minusHours(random.nextInt(40)); // Mis à dispo il y a 0-40h
            LocalDateTime dateExp = dateMise.plusHours(48);

            Reservation r = new Reservation();
            r.setAdherent(adherent);
            r.setOuvrage(ouvrage);
            r.setExemplaireAttribue(exemplaire);
            r.setDateReservation(dateMise.minusDays(random.nextInt(10)));
            r.setStatutReservation(StatutReservation.DISPONIBLE);
            r.setDateMiseDisposition(dateMise);
            r.setDateExpiration(dateExp);

            exemplaire.setStatutExemplaire(StatutExemplaire.RESERVE);
            exemplaireRepository.save(exemplaire);

            reservationRepository.save(r);
        }

        // 3. Réservations SATISFAITE (retirées, devenues emprunts)
        int nbSatisfaite = 15;
        for (int i = 0; i < nbSatisfaite && !reserveExemplaires.isEmpty(); i++) {
            Adherent adherent = adherents.get(random.nextInt(adherents.size()));
            if (adherent.getStatutAdherent() != StatutAdherent.ACTIF) continue;

            Exemplaire exemplaire = reserveExemplaires.remove(random.nextInt(reserveExemplaires.size()));
            Ouvrage ouvrage = exemplaire.getOuvrage();

            LocalDateTime dateMise = now.minusDays(random.nextInt(5) + 1);
            LocalDateTime dateRetrait = dateMise.plusHours(random.nextInt(40));

            Reservation r = new Reservation();
            r.setAdherent(adherent);
            r.setOuvrage(ouvrage);
            r.setExemplaireAttribue(exemplaire);
            r.setDateReservation(dateMise.minusDays(random.nextInt(10)));
            r.setStatutReservation(StatutReservation.SATISFAITE);
            r.setDateMiseDisposition(dateMise);
            r.setDateExpiration(dateMise.plusHours(48));
            r.setDateRetrait(dateRetrait);

            // L'exemplaire devient EMPRUNTE
            exemplaire.setStatutExemplaire(StatutExemplaire.EMPRUNTE);

            // Créer l'emprunt correspondant
            Emprunt emprunt = new Emprunt();
            emprunt.setAdherent(adherent);
            emprunt.setExemplaire(exemplaire);
            emprunt.setDateEmprunt(dateRetrait);
            emprunt.setDateRetourPrevue(dateRetrait.plusDays(adherent.getCategorie().getDureeEmpruntJours()));
            emprunt.setStatutEmprunt(StatutEmprunt.EN_COURS);

            empruntRepository.save(emprunt);
            reservationRepository.save(r);
        }

        // 4. Réservations EXPIREE (non retirées dans les 48h)
        int nbExpiree = 10;
        for (int i = 0; i < nbExpiree; i++) {
            Adherent adherent = adherents.get(random.nextInt(adherents.size()));
            Ouvrage ouvrage = ouvrages.get(random.nextInt(ouvrages.size()));

            if (reservationRepository.existsByAdherentIdAndOuvrageIdAndStatutReservationIn(
                    adherent.getId(), ouvrage.getId(),
                    List.of(StatutReservation.EN_ATTENTE, StatutReservation.DISPONIBLE))) {
                continue;
            }

            LocalDateTime dateMise = now.minusDays(3 + random.nextInt(10)); // Expiré il y a 3-12 jours
            LocalDateTime dateExp = dateMise.plusHours(48);

            Reservation r = new Reservation();
            r.setAdherent(adherent);
            r.setOuvrage(ouvrage);
            r.setDateReservation(dateMise.minusDays(random.nextInt(10)));
            r.setStatutReservation(StatutReservation.EXPIREE);
            r.setDateMiseDisposition(dateMise);
            r.setDateExpiration(dateExp);

            reservationRepository.save(r);
        }

        // 5. Réservations ANNULEE
        int nbAnnulee = 10;
        for (int i = 0; i < nbAnnulee; i++) {
            Adherent adherent = adherents.get(random.nextInt(adherents.size()));
            Ouvrage ouvrage = ouvrages.get(random.nextInt(ouvrages.size()));

            if (reservationRepository.existsByAdherentIdAndOuvrageIdAndStatutReservationIn(
                    adherent.getId(), ouvrage.getId(),
                    List.of(StatutReservation.EN_ATTENTE, StatutReservation.DISPONIBLE))) {
                continue;
            }

            LocalDateTime dateResa = now.minusDays(random.nextInt(20));
            LocalDateTime dateAnn = dateResa.plusDays(1 + random.nextInt(10));

            Reservation r = new Reservation();
            r.setAdherent(adherent);
            r.setOuvrage(ouvrage);
            r.setDateReservation(dateResa);
            r.setStatutReservation(StatutReservation.ANNULEE);
            r.setDateAnnulation(dateAnn);

            reservationRepository.save(r);
        }

        exemplaireRepository.saveAll(exemplaires);
    }

    private void ensureComptesPersonnel() {
        // Vérifier si admin existe déjà
        if (utilisateurRepository.existsByRole(RoleUtilisateur.ADMIN)) {
            return;
        }

        String defaultPassword = "Admin@2024!"; // Respecte PasswordPolicy (12+, maj, min, chiffre, spécial)

        // Admin principal
        Utilisateur admin = new Utilisateur();
        admin.setIdentifiant("admin");
        admin.setEmail("admin@biblio.univ.fr");
        admin.setNom("Administrateur");
        admin.setPrenom("Principal");
        admin.setMotDePasseHash(passwordEncoder.encode(defaultPassword));
        admin.setRole(RoleUtilisateur.ADMIN);
        admin.setActif(true);
        utilisateurRepository.save(admin);

        // Bibliothécaires
        String[] biblioIdents = {"biblio1", "biblio2", "biblio3"};
        String[] biblioNoms = {"Durand", "Martin", "Bernard"};
        String[] biblioPrenoms = {"Sophie", "Pierre", "Marie"};

        for (int i = 0; i < biblioIdents.length; i++) {
            Utilisateur biblio = new Utilisateur();
            biblio.setIdentifiant(biblioIdents[i]);
            biblio.setEmail(biblioIdents[i] + "@biblio.univ.fr");
            biblio.setNom(biblioNoms[i]);
            biblio.setPrenom(biblioPrenoms[i]);
            biblio.setMotDePasseHash(passwordEncoder.encode("Biblio@" + (i + 1) + "2024!"));
            biblio.setRole(RoleUtilisateur.BIBLIOTHECAIRE);
            biblio.setActif(true);
            utilisateurRepository.save(biblio);
        }

    }

    // ========== MÉTHODES UTILITAIRES ==========

    private String generateIsbn(long counter) {
        // ISBN-13 format: 978-2-XXXXXXXXX-X
        String base = "9782" + String.format("%09d", counter % 1000000000);
        int checkDigit = calculateIsbn13CheckDigit(base);
        return base.substring(0, 3) + "-" + base.substring(3, 4) + "-"
                + base.substring(4, 10) + "-" + base.substring(10, 12) + "-"
                + checkDigit;
    }

    private int calculateIsbn13CheckDigit(String first12) {
        int sum = 0;
        for (int i = 0; i < 12; i++) {
            int digit = Character.getNumericValue(first12.charAt(i));
            sum += (i % 2 == 0) ? digit : digit * 3;
        }
        int check = (10 - (sum % 10)) % 10;
        return check;
    }

    private String generateClassification(String domaine) {
        // Classification Dewey simplifiée
        Map<String, String> dewey = Map.of(
                "Informatique", "005",
                "Mathématiques", "510",
                "Physique", "530",
                "Littérature", "800",
                "Histoire", "900",
                "Économie", "330",
                "Droit", "340",
                "Médecine", "610",
                "Chimie", "540",
                "Biologie", "570"
        );
        String base = dewey.getOrDefault(domaine, "000");
        return base + "." + ThreadLocalRandom.current().nextInt(10);
    }

    private String generateResume(String titre, String domaine) {
        return "Cet ouvrage traite de " + titre.toLowerCase() + " dans le domaine de " + domaine.toLowerCase()
                + ". Il présente les concepts fondamentaux, les méthodes avancées et les applications pratiques."
                + " Ouvrage de référence pour les étudiants et professionnels.";
    }

    private String generateBiographie(String nom, String prenom, String domaine) {
        String nomComplet = (prenom != null ? prenom + " " : "") + nom;
        return nomComplet + " est un auteur reconnu dans le domaine de " + domaine.toLowerCase()
                + ". Ses travaux ont contribué significativement à l'avancement de la discipline.";
    }

    private String randomNationalite(Random random) {
        String[] nationalites = {"Française", "Américaine", "Britannique", "Allemande", "Italienne",
                "Espagnole", "Chinoise", "Japonaise", "Russe", "Indienne", "Brésilienne", "Canadienne"};
        return nationalites[random.nextInt(nationalites.length)];
    }

    private LocalDate randomDateNaissance(Random random) {
        int year = 1930 + random.nextInt(70); // 1930-1999
        int month = 1 + random.nextInt(12);
        int day = 1 + random.nextInt(28);
        return LocalDate.of(year, month, day);
    }

    private LocalDate randomDateDeces(Random random, LocalDate naissance) {
        if (naissance == null) return null;
        int deathYear = naissance.getYear() + 60 + random.nextInt(40);
        if (deathYear > LocalDate.now().getYear()) return null;
        int month = 1 + random.nextInt(12);
        int day = 1 + random.nextInt(28);
        return LocalDate.of(deathYear, month, day);
    }

    private String generatePhone(Random random) {
        return "0" + (1 + random.nextInt(9)) + " "
                + String.format("%02d", random.nextInt(100)) + " "
                + String.format("%02d", random.nextInt(100)) + " "
                + String.format("%02d", random.nextInt(100)) + " "
                + String.format("%02d", random.nextInt(100));
    }

    private String generateAdresse(Random random) {
        String[] rues = {"Rue de la Paix", "Avenue des Champs", "Boulevard Central", "Place de la Mairie",
                "Rue du Commerce", "Avenue de l'Université", "Rue des Écoles", "Boulevard de la Gare"};
        int num = 1 + random.nextInt(200);
        String ville = "Ville" + (1 + random.nextInt(50));
        int cp = 10000 + random.nextInt(90000);
        return num + " " + rues[random.nextInt(rues.length)] + ", " + cp + " " + ville;
    }
}