CREATE TABLE utilisateur_privilege (
  id_utilisateur INT UNSIGNED NOT NULL,
  privilege VARCHAR(40) NOT NULL,
  PRIMARY KEY (id_utilisateur, privilege),
  CONSTRAINT fk_utilisateur_privilege FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE,
  CONSTRAINT ck_utilisateur_privilege CHECK (privilege IN (
    'VOIR_TABLEAU', 'GERER_CATALOGUE', 'GERER_CIRCULATION', 'GERER_ADHERENTS',
    'VOIR_STATISTIQUES', 'GERER_CONFIGURATION', 'GERER_COMPTES'
  ))
);

INSERT INTO utilisateur_privilege (id_utilisateur, privilege)
SELECT u.id_utilisateur, p.privilege
FROM utilisateur u
CROSS JOIN (
  SELECT 'VOIR_TABLEAU' AS privilege UNION ALL
  SELECT 'GERER_CATALOGUE' UNION ALL
  SELECT 'GERER_CIRCULATION' UNION ALL
  SELECT 'GERER_ADHERENTS' UNION ALL
  SELECT 'VOIR_STATISTIQUES' UNION ALL
  SELECT 'GERER_CONFIGURATION' UNION ALL
  SELECT 'GERER_COMPTES'
) p
WHERE u.role = 'ADMIN';

INSERT INTO utilisateur_privilege (id_utilisateur, privilege)
SELECT u.id_utilisateur, p.privilege
FROM utilisateur u
CROSS JOIN (
  SELECT 'VOIR_TABLEAU' AS privilege UNION ALL
  SELECT 'GERER_CATALOGUE' UNION ALL
  SELECT 'GERER_CIRCULATION' UNION ALL
  SELECT 'GERER_ADHERENTS' UNION ALL
  SELECT 'VOIR_STATISTIQUES'
) p
WHERE u.role = 'BIBLIOTHECAIRE';
