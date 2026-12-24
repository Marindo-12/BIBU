ALTER TABLE ouvrage
    ADD COLUMN duree_emprunt_jours SMALLINT UNSIGNED NULL,
    ADD CONSTRAINT ck_ouvrage_duree_emprunt
        CHECK (duree_emprunt_jours IS NULL OR (duree_emprunt_jours BETWEEN 1 AND 30));

ALTER TABLE emprunter
    ADD COLUMN rappel_echeance_envoye_le DATETIME NULL,
    ADD COLUMN rappel_retard_envoye_le DATETIME NULL;
