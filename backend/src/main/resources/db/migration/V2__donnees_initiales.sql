-- Valeurs d'exemple : à valider avec le cahier des charges
INSERT INTO categorie_profil (nom_categorie, description, quota_emprunt, duree_emprunt_jours) VALUES
  ('Étudiant',   'Étudiants inscrits',          3, 15),
  ('Enseignant', 'Enseignants et chercheurs',  10, 30),
  ('Personnel',  'Personnel administratif',     5, 21);

INSERT INTO parametre (code_parametre, nom_parametre, valeur_parametre, type_parametre, description) VALUES
  ('MAX_RENOUVELLEMENTS', 'Renouvellements maximum', '2', 'ENTIER', 'Nombre maximal de renouvellements par emprunt');
