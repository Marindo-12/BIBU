ALTER TABLE utilisateur
  ADD COLUMN code_2fa_hash VARCHAR(64) NULL,
  ADD COLUMN code_2fa_expire_le DATETIME NULL,
  ADD COLUMN code_2fa_envoye_le DATETIME NULL,
  ADD COLUMN code_2fa_tentatives INT NOT NULL DEFAULT 0;

UPDATE utilisateur
SET secret_2fa = NULL,
    deux_facteurs_actifs = FALSE;
