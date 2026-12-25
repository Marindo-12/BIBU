# Configuration du backend

Le backend charge le fichier `.env` situé à la racine du dépôt lorsqu'il est lancé depuis le dossier `backend`. Depuis un autre dossier ou en déploiement, fournissez les variables d'environnement au processus.

Variables requises :

- `DB_PASSWORD` : mot de passe MySQL de l'utilisateur `biblio`.
- `JWT_SECRET` : clé aléatoire d'au moins 32 octets.
- `BOOTSTRAP_ADMIN_IDENTIFIANT`, `BOOTSTRAP_ADMIN_MOT_DE_PASSE`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NOM` et `BOOTSTRAP_ADMIN_PRENOM` : créent le premier compte administrateur s'il n'en existe aucun. Le mot de passe doit contenir au moins 12 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial.
- `SMTP_USERNAME`, `SMTP_PASSWORD` et `SMTP_FROM` : identifiants Gmail SMTP. Pour Gmail, `SMTP_PASSWORD` doit être un mot de passe d'application Google, pas le mot de passe habituel du compte.
- `FRONTEND_URL` : URL publique du frontend, utilisée dans les liens de réinitialisation du mot de passe (par défaut `http://localhost:5173`).

Pour Gmail, configurez `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USERNAME` et `SMTP_FROM` avec l'adresse d'envoi, puis activez un mot de passe d'application dans les paramètres de sécurité Google. Ne partagez pas ce mot de passe et ne le commitez jamais. Les codes sont à usage unique, expirent après 5 minutes et sont limités à 5 tentatives; un nouvel envoi est possible après 30 secondes.

La connexion verrouille un compte pendant 30 minutes après cinq mots de passe incorrects. Les mots de passe créés, modifiés ou réinitialisés doivent contenir au moins 12 caractères, une majuscule, une minuscule, un chiffre et un caractère spécial. La limite effective est aussi de 72 octets UTF-8 avec l'encodeur BCrypt.

Configuration locale pour l'adresse d'envoi demandée :

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=<your_email>@gmail.com
SMTP_PASSWORD=<mot-de-passe-d-application-Google-sans-espaces>
SMTP_FROM=<your_email>@gmail.com
BOOTSTRAP_ADMIN_EMAIL=<your_email>@gmail.com
```

Ne commitez jamais `.env` et remplacez les valeurs d'exemple par des secrets uniques. Pour produire une clé JWT dans PowerShell :

```powershell
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

Le formulaire de connexion propose une réinitialisation du mot de passe par e-mail. Les liens sont à usage unique et expirent après 15 minutes; les demandes sont limitées à une par minute et révoquent les appareils de confiance après le changement du mot de passe.

## Outils de sécurité recommandés

- **Dependabot** : détecter les dépendances Maven/npm vulnérables et proposer des mises à jour.
- **CodeQL** ou **Semgrep** : analyser le code source (SAST) à chaque pull request.
- **OWASP ZAP** : effectuer un scan dynamique de l'application déployée en environnement de test.
- **Trivy** : analyser les images Docker, les configurations et les dépendances.
- **Gitleaks** : détecter les secrets ajoutés par erreur dans le dépôt.
- **Limitation de débit au reverse proxy** (Nginx ou Cloudflare) : limiter les requêtes par adresse IP sur `/api/auth/login` et `/api/auth/password-reset/request`, en complément du verrouillage par compte.

Le mot de passe configuré par `MYSQL_PASSWORD` n'est appliqué par MySQL qu'à l'initialisation du volume `mysql_data`. Le changer dans `.env` ne modifie pas le compte d'une base déjà créée. Si la connexion est refusée, utilisez le mot de passe existant du compte MySQL ou réconciliez volontairement la configuration avec celui-ci; ne supprimez pas le volume pour résoudre ce problème, car il contient les données de la bibliothèque.

L'application Spring écoute sur le port `8081`. Si ce port est occupé, définissez `SERVER_PORT` ou démarrez-la avec `--server.port=8082`.

Pour tester les trois rôles, choisissez localement `BOOTSTRAP_ADMIN_IDENTIFIANT=admin.test` et un mot de passe d'au moins 12 caractères. Après connexion, créez un compte de personnel de rôle `BIBLIOTHECAIRE` avec `m.douakh@edu.umi.ac.ma`, puis un profil adhérent avec `marindodkh@gmail.com`; choisissez par exemple les identifiants `bibliothecaire.test` et `adherent.test`, et définissez leurs mots de passe dans les formulaires. Si aucune catégorie d'adhérent active n'existe, créez-en une dans Administration avant de créer le profil. Chaque rôle utilise le mot de passe choisi à sa création et reçoit ses codes 2FA à son adresse e-mail. Les comptes de test ne sont pas insérés automatiquement dans la base.

## Importer des ouvrages en JSON

L'importation du catalogue utilise `POST /api/ouvrages/import` avec un jeton ADMIN ou BIBLIOTHECAIRE et un corps JSON contenant une propriété `ouvrages` (tableau). Les noms canoniques reprennent les propriétés Java/JSON de l'API (`sousTitre`, `anneePublication`, `nomAuteur`, `dateNaissance`, `codeBarres`, `statutExemplaire`). Les variantes en snake_case de ces propriétés sont également acceptées.

Chaque ouvrage nécessite un `titre`. ISBN et année sont facultatifs; lorsqu'ils sont présents, l'ISBN doit être unique et l'année comprise entre 1 et 32767, limite du type Java `Short` utilisé par le modèle. Les auteurs et exemplaires sont des tableaux facultatifs. Un exemplaire doit avoir un code-barres unique, un état (`NEUF`, `BON`, `ABIME`, `DETERIORE`), un rayon et une date d'acquisition au format `AAAA-MM-JJ`. Le prix est facultatif et limité à deux décimales. Le statut est facultatif (par défaut `DISPONIBLE`); `EMPRUNTE` et `RESERVE` sont refusés car le format d'import ne contient pas les prêts et réservations associés.

Le serveur vérifie les contraintes et les doublons en base avant toute écriture. L'import entier est transactionnel : une erreur invalide le lot et aucun ouvrage, auteur, lien `ecrire` ou exemplaire n'est conservé. Les auteurs existants ou répétés dans le lot sont réutilisés en comparant leur nom et prénom sans tenir compte de la casse ni des espaces superflus. La réponse donne le nombre d'ouvrages, auteurs créés/réutilisés, exemplaires et éléments ignorés (liens d'auteur dupliqués dans un même ouvrage). Aucune migration de schéma n'est nécessaire.

La suppression d'un ouvrage est disponible via `DELETE /api/ouvrages/{id}` pour les rôles ADMIN et BIBLIOTHECAIRE. Elle est refusée avec `409 Conflict` si l'ouvrage possède encore des exemplaires ou réservations afin de préserver l'historique et les relations.

Chaque ouvrage peut définir `dureeEmpruntJours` entre 1 et 30 jours. Lorsqu’elle n’est pas définie, la durée de la catégorie de l’adhérent reste utilisée comme valeur de repli. Cette durée est reprise pour les nouveaux prêts et les prolongations.

Les emprunts proches de leur échéance affichent un rappel dans les 5 derniers jours. Le planificateur envoie aussi un e-mail de rappel quand l’échéance approche ou quand un retour devient en retard, selon la préférence `alertesRetards` du profil adhérent. Dans le registre des emprunts, un retard permet de retourner l’ouvrage ou de le déclarer perdu avec une observation obligatoire.
