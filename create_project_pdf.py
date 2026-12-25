from pathlib import Path
import textwrap

OUT = Path(__file__).with_name('BIBU_Documentation_Globale.pdf')
W, H = 595, 842
LEFT, TOP, BOTTOM = 54, 785, 58

pages = []
ops = []
y = TOP

def new_page():
    global ops, y
    if ops:
        pages.append('\n'.join(ops))
    ops = []
    y = TOP

def esc(s):
    b = s.encode('cp1252', errors='replace')
    return '<' + b.hex().upper() + '>'

def line(text='', kind='body'):
    global y
    if kind == 'title':
        font, size, gap, color = 'F2', 23, 34, '153B50'
    elif kind == 'h1':
        font, size, gap, color = 'F2', 16, 25, '153B50'
    elif kind == 'h2':
        font, size, gap, color = 'F2', 11, 17, '147D77'
    elif kind == 'small':
        font, size, gap, color = 'F1', 8, 12, '35434B'
    else:
        font, size, gap, color = 'F1', 9, 14, '25313A'
    max_chars = 82 if kind in ('body', 'small') else 70
    pieces = textwrap.wrap(text, max_chars) or ['']
    for piece in pieces:
        if y-gap < BOTTOM:
            new_page()
        r,g,b = (int(color[i:i+2],16)/255 for i in (0,2,4))
        ops.append(f"q {r:.3f} {g:.3f} {b:.3f} rg BT /{font} {size} Tf 1 0 0 1 {LEFT} {y} Tm {esc(piece)} Tj ET Q")
        y -= gap

def para(t):
    line(t, 'body')
    yspace(5)

def yspace(n=8):
    global y
    y -= n

line('BIBU', 'title')
line('Bibliothèque Universitaire', 'h1')
line('Documentation générale du projet', 'h2')
yspace(18)
para('BIBU est une application web de gestion de bibliothèque destinée aux établissements d’enseignement. Elle centralise le catalogue, les exemplaires, les adhérents, les prêts, les réservations et les fonctions d’administration dans une interface unique.')
line('Objectifs', 'h2')
para('Le système permet de suivre le cycle de vie d’un document, de l’inscription au retour, de rendre les règles de prêt cohérentes et de donner aux adhérents un accès à leur espace personnel. Les tableaux de bord fournissent des indicateurs de suivi au personnel.')
line('Fonctionnalités', 'h1')
for t in [
    'Catalogue : ouvrages, auteurs, exemplaires, recherche, détails, import en lot et gestion des couvertures.',
    'Adhérents : profils, catégories, quotas, statuts, historique et préférences personnelles.',
    'Prêts : création, retour, renouvellement, échéances, retards et déclaration de perte.',
    'Réservations : file d’attente, attribution d’un exemplaire, délai de retrait et expiration automatique.',
    'Administration : comptes du personnel, paramètres, statistiques et tableaux de bord.',
    'Sécurité et notifications : authentification, deuxième facteur par e-mail, réinitialisation de mot de passe et rappels.'
]: para('• ' + t)

line('Architecture technique', 'h1')
para('L’application est organisée en trois blocs : une interface React, une API REST Spring Boot et une base de données MySQL. Le navigateur échange des données JSON avec le backend. Flyway versionne l’évolution du schéma; Docker Compose peut démarrer MySQL pour le développement.')
line('Technologies principales', 'h2')
for t in [
    'Frontend : React 19, TypeScript, Vite, React Router, Tailwind CSS, Recharts et Lucide.',
    'Backend : Java 17, Spring Boot, Spring MVC, Spring Security, Spring Data JPA, validation et Maven.',
    'Persistance : MySQL 8.4, migrations Flyway et H2 pour les tests.',
    'Échanges et courrier : API REST JSON et envoi SMTP pour les codes de vérification et notifications.'
]: para('• ' + t)

line('Organisation du dépôt', 'h1')
for t in [
    'backend/src/main/java/com/example/demo : contrôleurs web, services métier, sécurité, entités et dépôts.',
    'backend/src/main/resources/db/migration : migrations SQL versionnées V1 à V13.',
    'frontend/src/pages : écrans du personnel et portail adhérent.',
    'frontend/src/components : composants partagés, navigation, modales et graphiques.',
    'docs : documentation complémentaire, dont le modèle de données.',
    'docker-compose.yml : service MySQL de développement.'
]: para('• ' + t)

line('Rôles et parcours', 'h1')
line('ADMIN', 'h2'); para('Gère l’administration, les comptes du personnel, les paramètres et les fonctions de suivi. Il accède également aux opérations de bibliothèque.')
line('BIBLIOTHECAIRE', 'h2'); para('Gère au quotidien le catalogue, les exemplaires, les adhérents, les emprunts et les réservations.')
line('ADHERENT', 'h2'); para('Consulte le catalogue et les auteurs, accède à son portail et à son profil. Les routes et actions sont filtrées selon le rôle.')

line('Modèle de données', 'h1')
para('Les principales entités sont OUVRAGE, AUTEUR, EXEMPLAIRE, ADHERENT, CATEGORIE_PROFIL, EMPRUNTER, RESERVER, UTILISATEUR et PARAMETRE. Un ouvrage peut avoir plusieurs auteurs et plusieurs exemplaires. Les prêts relient un adhérent à un exemplaire; les réservations relient un adhérent à un ouvrage, avec attribution facultative d’un exemplaire.')
para('Le compte utilisateur est distinct de la fiche adhérent. Un compte adhérent peut être lié à une fiche; les comptes du personnel n’en nécessitent pas. Les migrations présentes dans le dépôt vont de V1 à V13 et couvrent notamment la sécurité, les préférences, la réinitialisation du mot de passe, le verrouillage de connexion et les rappels de prêt.')
line('Règles métier principales', 'h2')
for t in [
    'Le prêt dépend du statut de l’adhérent, de son quota et de la disponibilité de l’exemplaire.',
    'La durée peut être définie au niveau de l’ouvrage; sinon la durée de la catégorie de l’adhérent s’applique.',
    'Le renouvellement est limité à deux fois et peut être empêché par une réservation en attente.',
    'Les réservations sont servies en ordre FIFO; un exemplaire mis à disposition est retenu 48 heures.',
    'Les retards et échéances peuvent déclencher des rappels, selon les préférences du profil.'
]: para('• ' + t)

line('Sécurité et configuration', 'h1')
para('L’API utilise Spring Security et des jetons JWT. Les comptes disposent de rôles; l’authentification à deux facteurs peut envoyer un code par e-mail, avec prise en charge des appareils de confiance. Le backend contient aussi des mécanismes de politique de mot de passe, de limitation des tentatives et de réinitialisation.')
para('La configuration locale se fait par variables d’environnement et fichier .env. Les paramètres typiques couvrent l’accès MySQL, SMTP, l’administrateur initial et le secret JWT. Ne jamais inclure les valeurs du fichier .env, les mots de passe ou les clés dans un document diffusé. En production, utiliser des secrets dédiés et remplacer toute valeur de développement.')

line('Installation et lancement local', 'h1')
for t in [
    'Prérequis : JDK 17, Node.js 20+, npm et Docker avec Compose, ou un serveur MySQL compatible.',
    'Démarrer la base : docker compose up -d mysql (depuis la racine). Le port publié par défaut est 3307.',
    'Démarrer le backend : cd backend puis ./mvnw spring-boot:run (Windows : mvnw.cmd spring-boot:run). API sur le port 8081.',
    'Démarrer le frontend : cd frontend, npm install, puis npm run dev. Interface sur le port 5173.',
    'Le frontend utilise le proxy Vite configuré dans le projet pour joindre l’API locale.'
]: para('• ' + t)
line('Commandes utiles', 'h2')
para('Backend : ./mvnw test pour les tests; ./mvnw clean package pour construire le JAR. Frontend : npm run build pour compiler et produire le build; npm run lint pour ESLint. Les tests doivent être exécutés dans un environnement de développement configuré.')

line('Repères API', 'h1')
for t in [
    'Authentification et profil : /api/auth, /api/profil et routes dédiées à la vérification à deux facteurs.',
    'Catalogue et ressources : /api/ouvrages, /api/exemplaires et /api/auteurs.',
    'Circulation : /api/emprunts et /api/reservations.',
    'Adhérents et pilotage : /api/adherents et /api/dashboard.',
    'Administration : routes /api/admin pour les fonctions réservées à l’administrateur.'
]: para('• ' + t)
para('Les méthodes, formats des requêtes et autorisations exactes sont définis dans les contrôleurs backend. Le README racine et backend/README.md donnent des exemples complémentaires.')

line('Documentation et limites', 'h1')
para('Documents complémentaires : README.md, backend/README.md et docs/modele-donnees-bibu.md. Ce PDF décrit les composants trouvés dans le dépôt et sert de vue d’ensemble; il ne remplace pas les contrats détaillés des endpoints ni la configuration réelle de déploiement.')
para('Généré le 24 décembre 2026 à partir de l’état local du projet BIBU.')

if ops: pages.append('\n'.join(ops))

objs = []
def add(obj):
    objs.append(obj if isinstance(obj, bytes) else obj.encode('latin1')); return len(objs)

font1 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')
font2 = add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>')
page_ids=[]
for i, content in enumerate(pages):
    # Footer and page number
    content += f"\nq 0.45 0.52 0.56 RG 0.5 w 54 42 m 541 42 l S Q\nq 0.35 0.42 0.46 rg BT /F1 8 Tf 1 0 0 1 54 27 Tm <42494255202D20446F63756D656E746174696F6E2067656E6572616C65> Tj ET Q\nq 0.35 0.42 0.46 rg BT /F1 8 Tf 1 0 0 1 515 27 Tm {esc(str(i+1)+' / '+str(len(pages)))} Tj ET Q"
    stream=content.encode('latin1')
    stream_id=add(f'<< /Length {len(stream)} >>\nstream\n'.encode('latin1')+stream+b'\nendstream')
    page_id=add(f'<< /Type /Page /Parent PAGESID 0 R /MediaBox [0 0 {W} {H}] /Resources << /Font << /F1 {font1} 0 R /F2 {font2} 0 R >> >> /Contents {stream_id} 0 R >>')
    page_ids.append(page_id)
pages_id=add('<< /Type /Pages /Kids ['+' '.join(f'{p} 0 R' for p in page_ids)+f'] /Count {len(page_ids)} >>')
for idx,pid in enumerate(page_ids):
    objs[pid-1]=objs[pid-1].replace(b'PAGESID',str(pages_id).encode('ascii'))
catalog=add(f'<< /Type /Catalog /Pages {pages_id} 0 R >>')
pdf=bytearray(b'%PDF-1.4\n%\xe2\xe3\xcf\xd3\n')
offsets=[0]
for n,obj in enumerate(objs,1):
    offsets.append(len(pdf)); pdf.extend(f'{n} 0 obj\n'.encode()); pdf.extend(obj); pdf.extend(b'\nendobj\n')
xref=len(pdf); pdf.extend(f'xref\n0 {len(objs)+1}\n0000000000 65535 f \n'.encode())
for off in offsets[1:]: pdf.extend(f'{off:010} 00000 n \n'.encode())
pdf.extend(f'trailer\n<< /Size {len(objs)+1} /Root {catalog} 0 R >>\nstartxref\n{xref}\n%%EOF\n'.encode())
OUT.write_bytes(pdf)
print(f'Created {OUT} ({len(pages)} pages, {len(pdf)} bytes)')
