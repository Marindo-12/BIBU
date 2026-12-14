CREATE TABLE appareil_fiable (
  id_appareil BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_utilisateur INT UNSIGNED NOT NULL,
  empreinte_token CHAR(64) NOT NULL UNIQUE,
  date_creation DATETIME NOT NULL,
  date_expiration DATETIME NOT NULL,
  derniere_utilisation DATETIME NOT NULL,
  CONSTRAINT fk_appareil_fiable_utilisateur FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE,
  INDEX ix_appareil_fiable_utilisateur (id_utilisateur, date_expiration)
);
