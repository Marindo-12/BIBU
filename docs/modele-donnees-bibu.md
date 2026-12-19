# Modèle de données SGBIB

Ce document décrit le modèle réellement utilisé par le projet : migrations SQL `V1` à `V5` et règles métier du backend. Les noms des tables et colonnes suivent la base MySQL. Les annotations après `PK`/`FK` précisent les clés.

## Diagramme entité-association

```mermaid
erDiagram
    CATEGORIE_PROFIL ||--o{ ADHERENT : classe
    ADHERENT ||--o{ EMPRUNTER : effectue
    EXEMPLAIRE ||--o{ EMPRUNTER : concerne
    OUVRAGE ||--o{ EXEMPLAIRE : possede
    ADHERENT ||--o{ RESERVER : sollicite
    OUVRAGE ||--o{ RESERVER : porte_sur
    EXEMPLAIRE o|--o{ RESERVER : est_attribue_a
    OUVRAGE ||--o{ ECRIRE : a_pour_contribution
    AUTEUR ||--o{ ECRIRE : contribue
    ADHERENT o|--o| UTILISATEUR : compte

    CATEGORIE_PROFIL {
        int id_categorie PK
        varchar nom_categorie UK
        varchar description
        smallint quota_emprunt
        smallint duree_emprunt_jours
        enum statut_categorie
    }
    ADHERENT {
        int id_adherent PK
        int id_categorie FK
        varchar nom
        varchar prenom
        varchar numero_inscription UK
        varchar email UK
        varchar telephone
        varchar adresse
        date date_naissance
        date date_inscription
        enum statut_adherent
    }
    OUVRAGE {
        int id_ouvrage PK
        varchar isbn UK
        varchar titre
        varchar sous_titre
        varchar edition
        smallint annee_publication
        varchar langue
        varchar editeur
        varchar resume
        varchar domaine
        varchar classification
        varchar couverture_url
    }
    AUTEUR {
        int id_auteur PK
        varchar nom_auteur
        varchar prenom_auteur
        varchar nationalite
        date date_naissance
        date date_deces
        varchar biographie
    }
    ECRIRE {
        int id_ouvrage PK, FK
        int id_auteur PK, FK
        smallint ordre_auteur
        enum role_auteur
    }
    EXEMPLAIRE {
        int id_exemplaire PK
        int id_ouvrage FK
        varchar code_barres UK
        enum etat
        varchar rayon
        date date_acquisition
        decimal prix_acquisition
        enum statut_exemplaire
    }
    EMPRUNTER {
        int id_emprunt PK
        int id_adherent FK
        int id_exemplaire FK
        datetime date_emprunt
        datetime date_retour_prevue
        datetime date_retour_effective
        enum statut_emprunt
        tinyint nombre_renouvellements
        varchar observation
    }
    RESERVER {
        int id_reservation PK
        int id_adherent FK
        int id_ouvrage FK
        datetime date_reservation
        enum statut_reservation
        datetime date_mise_disposition
        datetime date_expiration
        datetime date_retrait
        int id_exemplaire_attribue FK
        datetime date_annulation
    }
    UTILISATEUR {
        int id_utilisateur PK
        varchar identifiant UK
        varchar email UK
        varchar nom
        varchar prenom
        varchar mot_de_passe_hash
        enum role
        int id_adherent FK, UK
        varchar secret_2fa
        boolean deux_facteurs_actifs
        boolean actif
    }
    PARAMETRE {
        varchar code_parametre PK
        varchar nom_parametre
        varchar valeur_parametre
        enum type_parametre
        varchar description
        datetime date_modification
    }
```

`UTILISATEUR.id_adherent` est facultatif et unique : un compte de rôle `ADHERENT` est lié à un adhérent, tandis que les rôles `ADMIN` et `BIBLIOTHECAIRE` n'ont pas de fiche adhérent. La relation `RESERVER` → `EXEMPLAIRE` est facultative jusqu'à la mise à disposition; la contrainte SQL garantit que l'exemplaire attribué appartient au même ouvrage que la réservation.

## Règles métier couvertes

### Adhérents et prêts

- L'adhérent doit être actif, ne pas avoir de prêt en retard et disposer d'un quota libre pour emprunter. Le quota et la durée du prêt viennent de sa catégorie.
- Un exemplaire détérioré ne peut pas être emprunté. Un exemplaire doit être disponible, sauf s'il est réservé à cet adhérent et que le délai de retrait n'est pas dépassé.
- Un seul prêt `EN_COURS` peut exister par exemplaire. La base le garantit aussi contre les opérations concurrentes.
- Le retour clôt le prêt et remet l'exemplaire à disposition. Si une réservation attend cet ouvrage, le prêt le plus ancien est servi en premier; le nouvel exemplaire est retenu 48 heures.
- Le nombre maximum de renouvellements est actuellement fixé à 2 dans `EmpruntService`. Le renouvellement est refusé lorsque ce maximum est atteint ou qu'une réservation est en attente pour l'exemplaire.

### Réservations

- Un adhérent ne peut avoir qu'une réservation active (`EN_ATTENTE` ou `DISPONIBLE`) pour un ouvrage donné.
- Un exemplaire ne peut être attribué qu'à une seule réservation `DISPONIBLE` à la fois.
- États : `EN_ATTENTE`, `DISPONIBLE`, `SATISFAITE`, `EXPIREE`, `ANNULEE`. Les dates de mise à disposition et d'expiration sont obligatoires à l'état `DISPONIBLE`; une réservation satisfaite doit avoir un exemplaire attribué et une date de retrait.
- La durée de mise à disposition est de 48 heures. Les dates et statuts d'expiration/annulation sont conservés pour l'historique.

### Éléments calculés en base

Les vues SQL `v_disponibilite_ouvrage`, `v_emprunt`, `v_quota_adherent` et `v_file_reservation` calculent respectivement la disponibilité, le retard, l'utilisation du quota et le rang FIFO des réservations en attente.

## Choix de représentation

Les dates de prêts et de réservations sont des `DATETIME`, les autres dates métier sont généralement des `DATE`. `ECRIRE` est une association porteuse d'attributs (`ordre_auteur`, `role_auteur`), avec une clé composée de l'ouvrage et de l'auteur. Les vues sont des données calculées et ne sont donc pas dessinées comme des entités modifiables.

Le diagramme MCD initial peut montrer un minimum d'un exemplaire par ouvrage ou d'un auteur par ouvrage; dans la base, l'ouvrage peut exister sans exemplaire et les contraintes de clés étrangères ne forcent pas la présence d'un auteur. Le diagramme ci-dessus reflète les cardinalités réalisables par le schéma plutôt qu'une obligation de gestion.
