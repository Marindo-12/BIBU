# Configuration du backend

Le backend charge les variables du fichier `.env` situé à la racine du dépôt lorsqu'il est lancé depuis `backend`.

Variables requises :

- `DB_PASSWORD` : mot de passe MySQL de l'utilisateur `biblio`.
- `JWT_SECRET` : clé aléatoire d'au moins 32 octets.
- `BOOTSTRAP_ADMIN_IDENTIFIANT`, `BOOTSTRAP_ADMIN_MOT_DE_PASSE`, `BOOTSTRAP_ADMIN_EMAIL`, `BOOTSTRAP_ADMIN_NOM` et `BOOTSTRAP_ADMIN_PRENOM` : créent le premier compte administrateur s'il n'en existe aucun. Le mot de passe doit contenir au moins 12 caractères.
- `SMTP_USERNAME`, `SMTP_PASSWORD` et `SMTP_FROM` : identifiants Gmail SMTP. Pour Gmail, `SMTP_PASSWORD` doit être un mot de passe d'application Google, pas le mot de passe habituel du compte.

Pour Gmail, configurez `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_USERNAME` et `SMTP_FROM` avec l'adresse d'envoi, puis activez un mot de passe d'application dans les paramètres de sécurité Google. Ne partagez pas ce mot de passe et ne le commitez jamais. Les codes sont à usage unique, expirent après 5 minutes et sont limités à 5 tentatives; un nouvel envoi est possible après 30 secondes.

Configuration locale pour l'adresse d'envoi demandée :

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=marindodkh@gmail.com
SMTP_PASSWORD=<mot-de-passe-d-application-Google-sans-espaces>
SMTP_FROM=marindodkh@gmail.com
BOOTSTRAP_ADMIN_EMAIL=douakhmohamed83@gmail.com
```

Ne commitez jamais `.env` et remplacez les valeurs d'exemple par des secrets uniques. Pour produire une clé JWT dans PowerShell :

```powershell
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

Le mot de passe configuré par `MYSQL_PASSWORD` n'est appliqué par MySQL qu'à l'initialisation du volume `mysql_data`. Le changer dans `.env` ne modifie pas le compte d'une base déjà créée. Si la connexion est refusée, utilisez le mot de passe existant du compte MySQL ou réconciliez volontairement la configuration avec celui-ci; ne supprimez pas le volume pour résoudre ce problème, car il contient les données de la bibliothèque.

L'application Spring écoute sur le port `8081`. Si ce port est occupé, définissez `SERVER_PORT` ou démarrez-la avec `--server.port=8082`.

Pour tester les trois rôles, choisissez localement `BOOTSTRAP_ADMIN_IDENTIFIANT=admin.test` et un mot de passe d'au moins 12 caractères. Après connexion, créez un compte de personnel de rôle `BIBLIOTHECAIRE` avec `m.douakh@edu.umi.ac.ma`, puis un profil adhérent avec `marindodkh@gmail.com`; choisissez par exemple les identifiants `bibliothecaire.test` et `adherent.test`, et définissez leurs mots de passe dans les formulaires. Si aucune catégorie d'adhérent active n'existe, créez-en une dans Administration avant de créer le profil. Chaque rôle utilise le mot de passe choisi à sa création et reçoit ses codes 2FA à son adresse e-mail. Les comptes de test ne sont pas insérés automatiquement dans la base.
