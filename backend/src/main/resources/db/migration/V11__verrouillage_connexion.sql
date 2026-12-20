ALTER TABLE utilisateur
  ADD COLUMN echecs_connexion INT NOT NULL DEFAULT 0,
  ADD COLUMN verrouillage_connexion_jusqua DATETIME NULL;
