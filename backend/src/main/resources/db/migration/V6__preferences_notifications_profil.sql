CREATE TABLE preference_notification (
  id_utilisateur INT UNSIGNED PRIMARY KEY,
  alertes_retards BOOLEAN NOT NULL DEFAULT TRUE,
  alertes_reservations BOOLEAN NOT NULL DEFAULT TRUE,
  alertes_activite BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_preference_notification_utilisateur FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE
);
