-- Bibliothèque universitaire : schéma MySQL 8.4+ (InnoDB, utf8mb4)
-- À exécuter dans une base vide (ex. : bibliotheque)

CREATE TABLE categorie_profil (
  id_categorie        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nom_categorie       VARCHAR(50)  NOT NULL UNIQUE,
  description         VARCHAR(255),
  quota_emprunt       SMALLINT UNSIGNED NOT NULL,
  duree_emprunt_jours SMALLINT UNSIGNED NOT NULL,
  statut_categorie    VARCHAR(10)  NOT NULL DEFAULT 'ACTIVE',
  CONSTRAINT ck_categorie_duree  CHECK (duree_emprunt_jours > 0),
  CONSTRAINT ck_categorie_statut CHECK (statut_categorie IN ('ACTIVE','INACTIVE'))
);

CREATE TABLE adherent (
  id_adherent        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_categorie       INT UNSIGNED NOT NULL,
  nom                VARCHAR(50) NOT NULL,
  prenom             VARCHAR(50) NOT NULL,
  numero_inscription VARCHAR(20) NOT NULL UNIQUE,
  email              VARCHAR(100) UNIQUE,
  telephone          VARCHAR(20),
  adresse            VARCHAR(255),
  date_naissance     DATE,
  date_inscription   DATE NOT NULL,
  statut_adherent    VARCHAR(15) NOT NULL DEFAULT 'ACTIF',
  CONSTRAINT fk_adherent_categorie FOREIGN KEY (id_categorie) REFERENCES categorie_profil(id_categorie),
  CONSTRAINT ck_adherent_statut CHECK (statut_adherent IN ('ACTIF','SUSPENDU','INACTIF'))
);

CREATE TABLE ouvrage (
  id_ouvrage        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  isbn              VARCHAR(17) UNIQUE,
  titre             VARCHAR(200) NOT NULL,
  sous_titre        VARCHAR(200),
  edition           VARCHAR(50),
  annee_publication SMALLINT UNSIGNED,
  langue            VARCHAR(30),
  editeur           VARCHAR(100),
  resume            VARCHAR(2000),
  domaine           VARCHAR(100),
  classification    VARCHAR(30),
  CONSTRAINT ck_ouvrage_annee CHECK (annee_publication > 0),
  INDEX ix_ouvrage_titre (titre)
);

CREATE TABLE auteur (
  id_auteur      INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nom_auteur     VARCHAR(100) NOT NULL,
  prenom_auteur  VARCHAR(100),
  nationalite    VARCHAR(50),
  date_naissance DATE,
  date_deces     DATE,
  biographie     VARCHAR(2000),
  CONSTRAINT ck_auteur_dates CHECK (date_deces >= date_naissance)
);

CREATE TABLE exemplaire (
  id_exemplaire     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_ouvrage        INT UNSIGNED NOT NULL,
  code_barres       VARCHAR(30) NOT NULL UNIQUE,
  etat              VARCHAR(20) NOT NULL,
  rayon             VARCHAR(30) NOT NULL,
  date_acquisition  DATE NOT NULL,
  prix_acquisition  DECIMAL(10,2),
  statut_exemplaire VARCHAR(15) NOT NULL DEFAULT 'DISPONIBLE',
  -- sert à la clé étrangère composée de reserver
  UNIQUE KEY uq_exemplaire_ouvrage (id_exemplaire, id_ouvrage),
  CONSTRAINT fk_exemplaire_ouvrage FOREIGN KEY (id_ouvrage) REFERENCES ouvrage(id_ouvrage),
  CONSTRAINT ck_exemplaire_etat CHECK (etat IN ('NEUF','BON','ABIME','DETERIORE')),
  CONSTRAINT ck_exemplaire_prix CHECK (prix_acquisition >= 0),
  CONSTRAINT ck_exemplaire_statut CHECK (statut_exemplaire IN ('DISPONIBLE','EMPRUNTE','RESERVE','PERDU','RETIRE'))
);

CREATE TABLE ecrire (
  id_ouvrage   INT UNSIGNED NOT NULL,
  id_auteur    INT UNSIGNED NOT NULL,
  ordre_auteur SMALLINT UNSIGNED NOT NULL,
  role_auteur  VARCHAR(20) NOT NULL DEFAULT 'AUTEUR',
  PRIMARY KEY (id_ouvrage, id_auteur),
  UNIQUE KEY uq_ecrire_ordre (id_ouvrage, ordre_auteur),
  CONSTRAINT fk_ecrire_ouvrage FOREIGN KEY (id_ouvrage) REFERENCES ouvrage(id_ouvrage),
  CONSTRAINT fk_ecrire_auteur  FOREIGN KEY (id_auteur)  REFERENCES auteur(id_auteur),
  CONSTRAINT ck_ecrire_ordre CHECK (ordre_auteur > 0),
  CONSTRAINT ck_ecrire_role  CHECK (role_auteur IN ('AUTEUR','COAUTEUR','TRADUCTEUR','DIRECTEUR'))
);

CREATE TABLE emprunter (
  id_emprunt             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_adherent            INT UNSIGNED NOT NULL,
  id_exemplaire          INT UNSIGNED NOT NULL,
  date_emprunt           DATETIME NOT NULL,
  date_retour_prevue     DATETIME NOT NULL,
  date_retour_effective  DATETIME,
  statut_emprunt         VARCHAR(15) NOT NULL DEFAULT 'EN_COURS',
  nombre_renouvellements TINYINT UNSIGNED NOT NULL DEFAULT 0,
  observation            VARCHAR(500),
  -- RG28 : un seul emprunt actif par exemplaire
  exemplaire_actif INT UNSIGNED GENERATED ALWAYS AS
    (IF(statut_emprunt = 'EN_COURS', id_exemplaire, NULL)) VIRTUAL,
  UNIQUE KEY uq_emprunt_actif (exemplaire_actif),
  INDEX ix_emprunt_adherent (id_adherent, statut_emprunt),
  CONSTRAINT fk_emprunt_adherent   FOREIGN KEY (id_adherent)   REFERENCES adherent(id_adherent),
  CONSTRAINT fk_emprunt_exemplaire FOREIGN KEY (id_exemplaire) REFERENCES exemplaire(id_exemplaire),
  CONSTRAINT ck_emprunt_statut CHECK (statut_emprunt IN ('EN_COURS','RETOURNE','PERDU')),
  CONSTRAINT ck_emprunt_prevue CHECK (date_retour_prevue >= date_emprunt),
  CONSTRAINT ck_emprunt_retour CHECK (date_retour_effective >= date_emprunt),
  CONSTRAINT ck_emprunt_coherence CHECK ((statut_emprunt = 'RETOURNE') = (date_retour_effective IS NOT NULL))
);

CREATE TABLE reserver (
  id_reservation         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_adherent            INT UNSIGNED NOT NULL,
  id_ouvrage             INT UNSIGNED NOT NULL,
  date_reservation       DATETIME NOT NULL,
  statut_reservation     VARCHAR(15) NOT NULL DEFAULT 'EN_ATTENTE',
  date_mise_disposition  DATETIME,
  date_expiration        DATETIME,
  date_retrait           DATETIME,
  id_exemplaire_attribue INT UNSIGNED,
  date_annulation        DATETIME,
  -- RG34 : une seule réservation active par adhérent et ouvrage
  cle_active TINYINT GENERATED ALWAYS AS
    (IF(statut_reservation IN ('EN_ATTENTE','DISPONIBLE'), 1, NULL)) VIRTUAL,
  UNIQUE KEY uq_reservation_active (id_adherent, id_ouvrage, cle_active),
  -- un exemplaire n'est retenu que pour une réservation à la fois
  exemplaire_retenu INT UNSIGNED GENERATED ALWAYS AS
    (IF(statut_reservation = 'DISPONIBLE', id_exemplaire_attribue, NULL)) VIRTUAL,
  UNIQUE KEY uq_exemplaire_retenu (exemplaire_retenu),
  INDEX ix_reservation_fifo (id_ouvrage, statut_reservation, date_reservation, id_reservation),
  CONSTRAINT fk_reservation_adherent FOREIGN KEY (id_adherent) REFERENCES adherent(id_adherent),
  CONSTRAINT fk_reservation_ouvrage  FOREIGN KEY (id_ouvrage)  REFERENCES ouvrage(id_ouvrage),
  -- l'exemplaire attribué doit appartenir à l'ouvrage réservé
  CONSTRAINT fk_reservation_exemplaire FOREIGN KEY (id_exemplaire_attribue, id_ouvrage)
    REFERENCES exemplaire(id_exemplaire, id_ouvrage),
  CONSTRAINT ck_reservation_statut CHECK (statut_reservation IN ('EN_ATTENTE','DISPONIBLE','SATISFAITE','EXPIREE','ANNULEE')),
  -- RG38, RG39
  CONSTRAINT ck_reservation_disponible CHECK (statut_reservation <> 'DISPONIBLE' OR
    (id_exemplaire_attribue IS NOT NULL AND date_mise_disposition IS NOT NULL AND date_expiration IS NOT NULL)),
  CONSTRAINT ck_reservation_delai CHECK (date_expiration = date_mise_disposition + INTERVAL 48 HOUR),
  CONSTRAINT ck_reservation_satisfaite CHECK (statut_reservation <> 'SATISFAITE' OR
    (id_exemplaire_attribue IS NOT NULL AND date_retrait IS NOT NULL))
);

CREATE TABLE parametre (
  code_parametre    VARCHAR(50) PRIMARY KEY,
  nom_parametre     VARCHAR(100) NOT NULL,
  valeur_parametre  VARCHAR(255) NOT NULL,
  type_parametre    VARCHAR(15)  NOT NULL,
  description       VARCHAR(500) NOT NULL,
  date_modification DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT ck_parametre_type CHECK (type_parametre IN ('ENTIER','TEXTE','BOOLEEN','DATE'))
);

-- Données calculées (section 4 du dictionnaire)
CREATE VIEW v_disponibilite_ouvrage AS
SELECT o.id_ouvrage, o.titre,
       COUNT(e.id_exemplaire) AS total_exemplaires,
       COALESCE(SUM(e.statut_exemplaire = 'DISPONIBLE' AND e.etat <> 'DETERIORE'), 0) AS nb_disponibles,
       ROUND(100 * COALESCE(SUM(e.statut_exemplaire = 'DISPONIBLE' AND e.etat <> 'DETERIORE'), 0)
             / NULLIF(COUNT(e.id_exemplaire), 0), 2) AS taux_disponibilite
FROM ouvrage o
LEFT JOIN exemplaire e ON e.id_ouvrage = o.id_ouvrage
GROUP BY o.id_ouvrage, o.titre;

CREATE VIEW v_emprunt AS
SELECT e.id_emprunt, e.id_adherent, e.id_exemplaire, e.date_emprunt,
       e.date_retour_prevue, e.date_retour_effective, e.statut_emprunt,
       (e.date_retour_effective IS NULL AND NOW() > e.date_retour_prevue) AS est_en_retard,
       GREATEST(DATEDIFF(COALESCE(e.date_retour_effective, NOW()), e.date_retour_prevue), 0) AS jours_retard
FROM emprunter e;

CREATE VIEW v_quota_adherent AS
SELECT a.id_adherent, c.quota_emprunt,
       COUNT(e.id_emprunt) AS nb_emprunts_total,
       COALESCE(SUM(e.statut_emprunt = 'EN_COURS'), 0) AS nb_emprunts_actifs,
       COALESCE(SUM(e.statut_emprunt = 'EN_COURS'), 0) >= c.quota_emprunt AS quota_atteint
FROM adherent a
JOIN categorie_profil c ON c.id_categorie = a.id_categorie
LEFT JOIN emprunter e ON e.id_adherent = a.id_adherent
GROUP BY a.id_adherent, c.quota_emprunt;

CREATE VIEW v_file_reservation AS
SELECT id_reservation, id_adherent, id_ouvrage, date_reservation,
       ROW_NUMBER() OVER (PARTITION BY id_ouvrage
                          ORDER BY date_reservation, id_reservation) AS rang_file
FROM reserver
WHERE statut_reservation = 'EN_ATTENTE';
