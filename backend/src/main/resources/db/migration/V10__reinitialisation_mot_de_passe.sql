ALTER TABLE utilisateur
  ADD COLUMN reset_mot_de_passe_hash VARCHAR(64) NULL UNIQUE,
  ADD COLUMN reset_mot_de_passe_expire_le DATETIME NULL,
  ADD COLUMN reset_mot_de_passe_demande_le DATETIME NULL;
