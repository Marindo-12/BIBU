ALTER TABLE reserver
    ADD COLUMN code_certificat CHAR(6) NULL;

UPDATE reserver
SET code_certificat = LPAD(CONV(id_reservation, 10, 36), 6, '0')
WHERE code_certificat IS NULL;

ALTER TABLE reserver
    MODIFY COLUMN code_certificat CHAR(6) NOT NULL,
    ADD CONSTRAINT uq_reserver_code_certificat UNIQUE (code_certificat),
    ADD CONSTRAINT ck_reserver_code_certificat
        CHECK (code_certificat REGEXP '^[A-Z0-9]{6}$');

ALTER TABLE emprunter
    ADD COLUMN code_certificat CHAR(6) NULL;

UPDATE emprunter
SET code_certificat = LPAD(CONV(id_emprunt, 10, 36), 6, '0')
WHERE code_certificat IS NULL;

ALTER TABLE emprunter
    MODIFY COLUMN code_certificat CHAR(6) NOT NULL,
    ADD CONSTRAINT uq_emprunter_code_certificat UNIQUE (code_certificat),
    ADD CONSTRAINT ck_emprunter_code_certificat
        CHECK (code_certificat REGEXP '^[A-Z0-9]{6}$');
