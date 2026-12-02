# EVENTN Tunisie — Backend Java (agregateur-evenements)

API REST en **Java 22** (serveur `com.sun.net.httpserver`, Gson, JDBC/HikariCP) + **MySQL / MariaDB**.
Architecture d'origine conservée : `router → controller → service → dao → base`, DTO en `record`.
Le front React (`eventn-front`) l'appelle via `/api/*` (le proxy Vite retire le préfixe `/api`).

```
React (Vite :5173)  ──/api/*──►  Java (:8081)  ──JDBC──►  MySQL (:3306)
```

## Lancer

Prérequis : JDK 22, Maven, MySQL/MariaDB démarré (XAMPP convient).

```powershell
# 1. (une fois) variables d'environnement — voir la section « Configuration »
$env:ADMIN_EMAIL = "admin@exemple.tn"      # crée / maintient un compte ADMIN
$env:ADMIN_PASSWORD = "<mot de passe fort>"
$env:QR_SECRET = "<chaîne aléatoire longue>"

# 2. build + démarrage (le schéma est créé / migré automatiquement)
mvn package -DskipTests
java -jar target/agregateur_evenements-1.0-SNAPSHOT.jar      # http://localhost:8081  →  GET /sante
```

> Maven doit tourner avec un **JDK 22** (`JAVA_HOME`). Si `mvn -v` annonce Java 17, pointez `JAVA_HOME` vers le JDK 22.

Au premier démarrage : création de la base `agregateur_evenements`, des tables, des référentiels
(catégories, 14 lieux géolocalisés, sources), du compte admin, et — si la table `evenement` est vide et
`SEED_DEMO=true` — de 9 événements d'exemple avec leurs missions (de vraies lignes MySQL, pas des tableaux dans le front).

Front : `cd eventn-front && npm install && npm run dev` → http://localhost:5173

## Comptes de démonstration

`.\scripts\comptes-demo.ps1` crée (ou réinitialise) un compte par rôle — administrateur, deux organisateurs,
deux participants — avec des mots de passe forts générés à chaque exécution, et une activité réelle (événements
attribués, réservations, billet scanné, paiement, candidatures). Les identifiants sont écrits **uniquement** dans
`COMPTES_DEMO.local.md` (ignoré par git). Détail des comptes et des interfaces : `eventn-front/ROLES.md`.

## Configuration (variables d'environnement)

| Variable | Défaut | Rôle |
|---|---|---|
| `DB_HOST` `DB_PORT` `DB_NAME` | `localhost` `3306` `agregateur_evenements` | Connexion MySQL |
| `DB_USER` `DB_PASSWORD` | `root` / *(vide)* | Identifiants MySQL (**à changer en production**) |
| `PORT` | `8081` | Port HTTP |
| `APP_URL` | `http://localhost:5173` | URL publique du front (liens des e-mails) |
| `CORS_ORIGINS` | `http://localhost:5173,http://localhost:4173` | Origines autorisées (CORS) |
| `SESSION_HOURS` | `72` | Durée de vie d'une session |
| `QR_SECRET` | *(secret de dev)* | **À définir en production** : clé HMAC de signature des QR codes |
| `ADMIN_EMAIL` `ADMIN_PASSWORD` | *(vide)* | Compte ADMIN créé au démarrage (aucun compte par défaut) |
| `SEED_DEMO` | `true` | Insère des événements d'exemple si la base n'en a aucun. `false` en production |
| `REQUIRE_EMAIL_VERIFICATION` | `false` | Si `true`, connexion / réservation refusées tant que l'e-mail n'est pas confirmé |
| `MAIL_HOST` `MAIL_PORT` `MAIL_USER` `MAIL_PASSWORD` `MAIL_FROM` | *(vide)* | SMTP. **Sans `MAIL_HOST`, les e-mails sont écrits dans la console du serveur** (mode dev) |
| `RATE_LIMIT_AUTH` `RATE_LIMIT_WINDOW_SEC` | `10` / `300` | Tentatives par fenêtre sur les routes d'authentification |
| `MAX_PLACES_PER_USER` | `10` | Places max par personne et par événement |
| `DB_POOL_SIZE` | `10` | Taille du pool de connexions |

## Fonctionnalités

- **Authentification** : inscription, connexion, déconnexion, BCrypt (coût 12 ; les anciens hash PBKDF2 sont migrés à la connexion),
  sessions à jeton opaque (seul le **SHA-256** du jeton est stocké) avec expiration, mot de passe oublié / réinitialisation,
  vérification d'e-mail, jetons à usage unique, anti-énumération de comptes, limitation de débit.
- **Rôles** `USER`, `ORGANIZER`, `ADMIN`, vérifiés côté serveur sur chaque route ; propriété des ressources contrôlée
  (un organisateur ne voit / ne modifie que ses événements, missions, candidatures, réservations, scans, statistiques).
- **Événements** : CRUD, publication / dépublication, modération admin (approuver / rejeter), recherche, filtres, tri, pagination,
  capacité, image, coordonnées GPS du lieu.
- **Référentiels** : catégories, lieux (latitude / longitude / région pour la carte), sources.
- **Réservations & billets** : capacité vérifiée **sous verrou de ligne** (aucune survente, testé avec 8 requêtes simultanées),
  un billet unique par réservation, QR signé HMAC, annulation, statut de paiement.
- **Contrôle d'accès** : `POST /billets/scan` valide le QR côté serveur ; passage atomique `VALIDE → SCANNE`
  (un billet n'est jamais accepté deux fois, même en scans simultanés) ; journal de tous les scans (OK, DOUBLON, INCONNU, INVALIDE, ANNULE…).
- **Volontariat** : missions, candidatures, acceptation / refus / réaffectation, quota respecté sous verrou, pas de doublon.
- **Tableaux de bord** : statistiques organisateur (par organisateur) et plateforme (admin), calculées en SQL.
- **Sécurité** : requêtes 100 % paramétrées (JDBC `PreparedStatement`), validation des entrées, CORS configurable, en-têtes
  (`nosniff`, `X-Frame-Options`, `no-store`), corps limité à 1 Mo, erreurs internes sans détail, secrets via l'environnement.

## Base de données

`config/SchemaInitializer` est **idempotent et non destructif** (l'ancien `database.sql` faisait `DROP DATABASE`).

| Table | Statut | Contenu |
|---|---|---|
| `utilisateur` | modifiée | + `role`, `statut` (ACTIF/SUSPENDU), `email_verifie`, `organisation`, `organisateur_verifie`, `derniere_connexion` |
| `session_token` | modifiée | + `expires_at` ; `token` contient désormais le **hash** SHA-256 (les anciens jetons en clair sont purgés : reconnexion nécessaire) |
| `source`, `categorie` | inchangées | |
| `lieu` | modifiée | + `latitude`, `longitude`, `region` |
| `evenement` | modifiée | + `organisateur_id` (FK), `capacite`, `image_url`, `publie`, `moderation` (APPROUVE/REJETE/EN_ATTENTE), `postes_benevoles` ; FK `source/categorie/lieu` passées de `CASCADE` à **`RESTRICT`** (supprimer une catégorie ne supprime plus ses événements) ; index |
| `jeton_securite` | **nouvelle** | jetons de réinitialisation et de vérification d'e-mail (`type`, `token_hash` unique, expiration, `utilise_le`) |
| `reservation` | **nouvelle** | utilisateur, événement, quantité, prix, montant, `statut` (CONFIRMEE/ANNULEE), `statut_paiement` (GRATUIT/EN_ATTENTE/PAYE) |
| `billet` | **nouvelle** | 1 par réservation : `code` unique (`TN-XXXXXXXXXXXX`), quantité, `statut` (VALIDE/SCANNE/ANNULE), `scanne_le`, `scanne_par` |
| `scan_billet` | **nouvelle** | journal d'accès : résultat, message, scanneur, date |
| `mission` | **nouvelle** | missions de volontariat d'un événement (quota, statut OUVERTE/FERMEE) |
| `candidature` | **nouvelle** | `UNIQUE(mission_id, utilisateur_id)`, statut EN_ATTENTE/ACCEPTEE/REFUSEE |

Clés étrangères, contraintes d'unicité et index sur toutes les colonnes de jointure / filtre ; transactions sur les écritures multi-tables.

## API

Erreurs : `{"erreur": "message"}` avec 400 (validation), 401 (non authentifié / session expirée), 403 (rôle ou propriété),
404, 409 (conflit métier : complet, doublon…), 429 (trop de tentatives), 500. Authentification : `Authorization: Bearer <token>`.
Dates : ISO `2026-12-31T20:00:00` (heure locale). Pages : `{ elements, page, taille, total, totalPages }`.

Accès : 🌐 public · 🔓 token optionnel · 🔒 connecté · 🎫 ORGANIZER/ADMIN · 🛡 ADMIN

### Authentification (`/auth`) — limitées en débit
| | Route | Corps / remarques |
|---|---|---|
| 🌐 | `POST /auth/inscription` | `{nom, email, motDePasse, role?: USER\|ORGANIZER, organisation?}` — mot de passe ≥ 8 car. avec lettre + chiffre → 201 |
| 🌐 | `POST /auth/connexion` | `{email, motDePasse}` → `{token, expiresAt, utilisateur}` |
| 🌐 | `POST /auth/mot-de-passe-oublie` | `{email}` — réponse identique que le compte existe ou non |
| 🌐 | `POST /auth/reinitialiser-mot-de-passe` | `{token, motDePasse}` — usage unique ; révoque toutes les sessions |
| 🌐 | `POST /auth/verifier-email` | `{token}` |
| 🔒 | `POST /auth/deconnexion` · `GET /auth/moi` · `PUT /auth/moi` `{nom, organisation}` | |
| 🔒 | `POST /auth/changer-mot-de-passe` `{ancien, nouveau}` · `POST /auth/renvoyer-verification` · `POST /auth/devenir-organisateur` | |

### Événements et référentiels
| | Route | Remarques |
|---|---|---|
| 🌐 | `GET /evenements` | Publiés et approuvés. Filtres : `q, categorieId, lieuId, ville, region, prixMin, prixMax, gratuit, depuis, jusqua, aVenir`, `tri` (`date,-date,prix,-prix,titre,recent,popularite`), `page, taille` (≤ 200) |
| 🔓 | `GET /evenements/{id}` | Un événement non visible n'est accessible qu'à son organisateur / un admin (sinon 404) |
| 🎫 | `POST /evenements` · `PUT /evenements/{id}` · `DELETE /evenements/{id}` | Propriétaire ou admin. Corps : `titre, description, dateDebut, dateFin, prix, lienExterne, imageUrl, sourceId?, categorieId, lieuId, capacite?, postesBenevoles?`. Suppression refusée (409) s'il existe des réservations confirmées |
| 🎫 | `PATCH /evenements/{id}/publication` `{publie}` · `GET /evenements/{id}/reservations` | |
| 🎫 | `GET /organisateur/evenements` | Mes événements, tous statuts (mêmes filtres + `publie`, `moderation`) |
| 🌐 | `GET /categories` · `GET /lieux` · `GET /sources` | Lieux avec `latitude, longitude, region` |
| 🛡 | `POST/PUT/DELETE /categories[/{id}]` · `PUT/DELETE /lieux/{id}` · `POST/PUT/DELETE /sources[/{id}]` | 409 si l'élément est utilisé |
| 🎫 | `POST /lieux` | `{nom, adresse, ville, latitude, longitude, region?}` |

### Réservations, billets, contrôle d'accès
| | Route | Remarques |
|---|---|---|
| 🔒 | `POST /reservations` `{evenementId, quantite}` | 201 avec `billet {code, qr, statut}` ; 409 si complet / terminé / limite par personne |
| 🔒 | `GET /reservations/moi` · `GET /reservations/{id}` · `DELETE /reservations/{id}` | Annulation : avant le début, billet non scanné |
| 🎫 | `PATCH /reservations/{id}/paiement` `{statut: PAYE\|EN_ATTENTE}` | Encaissement sur place |
| 🎫 | `POST /billets/scan` `{code, evenementId?}` | `code` = contenu du QR (`TN-…​.signature`), JSON de l'ancien format, ou code saisi. → `{ok, resultat, message, quantite, titulaire…}` ; `resultat` ∈ OK, DOUBLON, INCONNU, INVALIDE, ANNULE, AUTRE_EVENEMENT, TERMINE |
| 🎫 | `GET /organisateur/scans?limite=` | Journal des scans |

### Volontariat
| | Route | Remarques |
|---|---|---|
| 🔓 | `GET /missions?evenementId=` · `GET /missions/{id}` | Missions ouvertes ; `maCandidatureId/Statut` si connecté |
| 🎫 | `POST /missions` · `PUT /missions/{id}` · `DELETE /missions/{id}` | `{evenementId, titre, description, lieu, avantage, icone, quota, statut}` ; événement possédé |
| 🔒 | `POST /missions/{id}/candidatures` `{etablissement, competences[], disponibilite}` | 409 : doublon, mission complète / fermée |
| 🔒 | `GET /candidatures/moi` · `DELETE /candidatures/{id}` | |
| 🎫 | `GET /organisateur/missions` · `GET /organisateur/candidatures?statut=` | |
| 🎫 | `PATCH /candidatures/{id}` `{statut: ACCEPTEE\|REFUSEE, missionId?}` | 409 si le quota est atteint |

### Statistiques et administration
| | Route | Remarques |
|---|---|---|
| 🌐 | `GET /statistiques/publiques` | `{villes, evenements, ajoutes, billets, benevoles}` |
| 🎫 | `GET /organisateur/statistiques` | Événements, publiés, réservations, billets vendus, revenu (+ encaissé, 30 j, évolution), places restantes, scans, bénévoles, répartition par région, performance par événement — **limité à l'organisateur connecté** |
| 🛡 | `GET /admin/utilisateurs?q&role&statut&page&taille` · `PATCH /admin/utilisateurs/{id}` `{role?, statut?: ACTIF\|SUSPENDU, organisateurVerifie?}` | Suspension = déconnexion immédiate ; un admin ne peut pas se rétrograder |
| 🛡 | `GET /admin/evenements` · `PATCH /admin/evenements/{id}/moderation` `{decision: APPROUVE\|REJETE\|EN_ATTENTE}` | |
| 🛡 | `GET /admin/reservations?statut&page&taille` · `GET /admin/statistiques` | |
| 🌐 | `GET /sante` | Santé |

## Tests

`scripts/api_test.py` : **150+ vérifications de bout en bout** contre le backend démarré (comptes créés à chaque exécution) :
inscription / connexion / sessions, vérification d'e-mail et réinitialisation (liens lus dans le journal du serveur),
CRUD et propriété des événements, anti-survente (8 réservations simultanées pour 3 places), QR signé / falsifié / doublon /
scans simultanés, volontariat (quota), statistiques isolées par organisateur, administration (suspension, modération,
référentiels), 401/403/404/409/429, CORS.

```powershell
java -jar target/agregateur_evenements-1.0-SNAPSHOT.jar > server.log 2>&1   # dans un autre terminal
$env:ADMIN_EMAIL="admin@exemple.tn"; $env:ADMIN_PASSWORD="…"
python scripts/api_test.py server.log
```

## Limites connues

- **Paiement en ligne** : aucune passerelle (Konnect, ClicToPay…) n'est branchée, faute d'identifiants. Les réservations payantes
  sont `EN_ATTENTE` (« à régler sur place ») et l'organisateur les passe à `PAYE`. Point d'extension : `ReservationService.reserver`.
- **E-mails** : sans `MAIL_HOST`, ils sont journalisés dans la console. Renseigner le SMTP pour un envoi réel.
- **Limitation de débit** en mémoire : valable pour une instance ; derrière plusieurs instances, la déplacer vers un store partagé.
  Derrière un reverse proxy, l'IP vue est celle du proxy (la limite par e-mail reste effective).
- **Scan par caméra** : l'interface saisit / colle le contenu du QR ; la lecture caméra n'est pas incluse.
- **Pas de HTTPS dans l'application** : à terminer au niveau du reverse proxy en production.
- Les créations d'événements par un organisateur sont publiées immédiatement (modération a posteriori par l'admin).
