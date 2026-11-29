# Comptoir caisse

Logiciel de caisse pour restaurant et commerce, en deux applications qui partagent les mêmes données en temps réel (Supabase) :

- **App PC** (Windows, Mac) : la caisse complète. Elle gère la salle, la prise de commande, l'encaissement, l'écran cuisine, les tickets et avoirs, les rapports et la clôture Z, le stock et les réglages. Elle imprime aussi les bons sur les imprimantes réseau.
- **App téléphone** : une télécommande pour la prise de commande en salle. Elle permet d'ouvrir une table, d'ajouter des articles et des notes, puis d'envoyer la commande. Elle s'installe depuis le navigateur, sans passer par un store.

## Organisation du dépôt

| Dossier | Contenu |
|---|---|
| `app/` | Interface commune : `index.html` (caisse complète), `mobile.html` (télécommande), `app.js`, `store-supabase.js`, `config.js` |
| `desktop/` | Application PC Electron : fenêtre, impression TCP 9100, mises à jour automatiques |
| `supabase/schema.sql` | Tables, rôles, règles de sécurité (RLS) et temps réel |
| `.github/workflows/` | `release.yml` construit les installeurs PC, `pages.yml` publie l'app téléphone |

## Mise en route (une seule fois)

### 1. Supabase
1. Ouvrez **SQL Editor > New query**, collez tout le contenu de `supabase/schema.sql`, puis cliquez sur **Run**.
2. Allez dans **Authentication > Users > Add user > Create new user**. Saisissez votre e-mail et un mot de passe, puis cochez *Auto Confirm User*. **Le premier compte créé devient administrateur.**
3. Dans **Authentication > Sign In / Providers > Email**, décochez *Confirm email*. Les comptes créés depuis l'app (Réglages > Équipe) fonctionnent alors tout de suite.
4. `app/config.js` contient l'URL du projet et la clé *publishable*. Ces deux valeurs sont publiques, car les règles RLS protègent les données. **Ne mettez jamais la clé secrète (`service_role`) dans le dépôt.**

### 2. App téléphone (GitHub Pages)
Dans **Settings > Pages > Build and deployment**, choisissez *Source : GitHub Actions*. À chaque modification de `app/`, le site est publié à l'adresse :

- Télécommande : `https://wallkdono.github.io/comptoir-caisse/mobile.html`
- Caisse complète dans le navigateur : `https://wallkdono.github.io/comptoir-caisse/`

Sur le téléphone, ouvrez le lien puis **ajoutez la page à l'écran d'accueil** : *Partager > Sur l'écran d'accueil* sur iPhone, *menu > Installer l'application* sur Android.

### 3. App PC (Releases GitHub)
Pour publier une version, créez une étiquette :
```bash
git tag v1.0.0 && git push origin v1.0.0
```
L'action « App PC » construit `Comptoir-caisse-Setup-x.y.z.exe` (Windows) et un `.dmg` (Mac), puis les dépose dans **Releases**. Une fois installée, l'app vérifie les nouvelles versions et propose « Mise à jour prête : redémarrer ».

> Les installeurs ne sont pas signés. Sous Windows, cliquez sur *Informations complémentaires > Exécuter quand même*. Sur Mac, faites un clic droit sur l'app puis *Ouvrir*. La mise à jour automatique sur Mac demande une signature Apple (compte développeur payant).

## Rôles
- **Administrateur** : tout, y compris la carte, les imprimantes et l'équipe (Réglages).
- **Serveur** : salle, commandes, encaissement, cuisine, tickets, rapports.
- **En attente** : aucun accès, tant qu'un administrateur ne lui a pas donné de rôle.

Ces règles sont appliquées par la base de données elle-même (RLS) : un serveur ne peut ni modifier la carte, ni les imprimantes, ni son propre rôle. Les tickets et les clôtures Z ne peuvent jamais être supprimés.

## Imprimantes réseau
Ajoutez vos imprimantes ESC/POS dans *Réglages > Imprimantes réseau* (administrateur) : adresse IP, port 9100, largeur 80 ou 58 mm, et catégories reçues (cuisine, bar…). Les bons sont imprimés par les **app PC** dont le « poste d'impression » est actif, ce qui est le réglage par défaut. Si plusieurs PC sont allumés, chaque bon ne sort qu'une fois.

## Développement
```bash
cd desktop && npm install && npm start      # lance l'app PC
cd app && python3 -m http.server 8080       # interface dans le navigateur
```
Si `config.js` est vide, l'app fonctionne en mode démo, avec les données gardées dans le navigateur.

## Avertissement
En France, un logiciel de caisse utilisé pour encaisser des clients doit être certifié (NF525 ou équivalent, loi anti-fraude TVA). Ce logiciel ne l'est pas.
