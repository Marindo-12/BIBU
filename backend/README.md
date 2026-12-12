# Configuration du backend

Le backend charge les variables du fichier `.env` situé à la racine du dépôt lorsqu'il est lancé depuis `backend`.

Variables requises :

- `DB_PASSWORD` : mot de passe MySQL de l'utilisateur `biblio`.
- `JWT_SECRET` : clé aléatoire d'au moins 32 octets.
- `BOOTSTRAP_ADMIN_IDENTIFIANT`, `BOOTSTRAP_ADMIN_MOT_DE_PASSE`, `BOOTSTRAP_ADMIN_NOM` et `BOOTSTRAP_ADMIN_PRENOM` : créent le premier compte administrateur s'il n'en existe aucun. `BOOTSTRAP_ADMIN_EMAIL` est facultatif.

Ne commitez jamais `.env` et remplacez les valeurs d'exemple par des secrets uniques. Pour produire une clé JWT dans PowerShell :

```powershell
$bytes = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
[Convert]::ToBase64String($bytes)
```

Le mot de passe configuré par `MYSQL_PASSWORD` n'est appliqué par MySQL qu'à l'initialisation du volume `mysql_data`. Le changer dans `.env` ne modifie pas le compte d'une base déjà créée. Si la connexion est refusée, utilisez le mot de passe existant du compte MySQL ou réconciliez volontairement la configuration avec celui-ci; ne supprimez pas le volume pour résoudre ce problème, car il contient les données de la bibliothèque.

L'application Spring écoute sur le port `8081`. Si ce port est occupé, définissez `SERVER_PORT` ou démarrez-la avec `--server.port=8082`.
