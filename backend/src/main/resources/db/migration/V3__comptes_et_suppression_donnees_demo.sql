CREATE TABLE utilisateur (
  id_utilisateur       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  identifiant          VARCHAR(100) NOT NULL UNIQUE,
  email                VARCHAR(254) UNIQUE,
  nom                  VARCHAR(100) NOT NULL,
  prenom               VARCHAR(100) NOT NULL,
  mot_de_passe_hash    VARCHAR(255) NOT NULL,
  role                 VARCHAR(20) NOT NULL,
  id_adherent          INT UNSIGNED UNIQUE,
  secret_2fa           VARCHAR(255),
  deux_facteurs_actifs BOOLEAN NOT NULL DEFAULT FALSE,
  actif                BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_utilisateur_adherent FOREIGN KEY (id_adherent)
    REFERENCES adherent(id_adherent) ON DELETE CASCADE,
  CONSTRAINT ck_utilisateur_role CHECK (role IN ('ADMIN','BIBLIOTHECAIRE','ADHERENT'))
);

ALTER TABLE utilisateur
  ADD CONSTRAINT ck_utilisateur_adherent_role
  CHECK ((role = 'ADHERENT' AND id_adherent IS NOT NULL)
      OR (role IN ('ADMIN','BIBLIOTHECAIRE') AND id_adherent IS NULL));

DELETE FROM parametre
WHERE code_parametre = 'MAX_RENOUVELLEMENTS'
  AND nom_parametre = 'Renouvellements maximum'
  AND valeur_parametre = '2';

DELETE FROM categorie_profil
WHERE (nom_categorie, description, quota_emprunt, duree_emprunt_jours) IN (
    ('Étudiant', 'Étudiants inscrits', 3, 15),
    ('Enseignant', 'Enseignants et chercheurs', 10, 30),
    ('Personnel', 'Personnel administratif', 5, 21)
  )
  AND NOT EXISTS (
    SELECT 1 FROM adherent a WHERE a.id_categorie = categorie_profil.id_categorie
  );
