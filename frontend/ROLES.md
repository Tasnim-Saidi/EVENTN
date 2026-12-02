# EVENTN Tunisie — Interfaces par rôle

Quatre profils. Chacun voit **sa propre navigation** (définie dans `src/config/roles.js`, source unique)
et le backend **revérifie chaque action** : masquer un bouton n'est qu'un confort, jamais une sécurité.

| Rôle | Comment on l'obtient |
|---|---|
| **Visiteur** | Personne non connectée |
| **Participant** (`USER`) | Inscription sur `/connexion` |
| **Organisateur** (`ORGANIZER`) | Bouton « Devenir organisateur » (header, profil, ou toute page organisateur), ou promotion par un admin |
| **Administrateur** (`ADMIN`) | Variables `ADMIN_EMAIL` / `ADMIN_PASSWORD` au démarrage du backend, ou promotion par un autre admin |

Les rôles sont **cumulatifs** : un organisateur peut tout faire comme participant ; un administrateur peut tout faire comme organisateur.

Après connexion, chaque rôle arrive sur **sa page d'accueil** : participant → `/decouvrir`, organisateur → `/espace-organisateur`,
administrateur → `/admin` (sauf s'il venait d'une page protégée : il y est renvoyé).

## Comptes de démonstration

Un compte par rôle, avec de l'activité réelle en base pour que chaque interface ait du contenu.

| Rôle | E-mail | Arrive sur | Ce qu'on y voit |
|---|---|---|---|
| Administrateur | `admin.demo@eventn.tn` | `/admin` | Tous les utilisateurs, modération, référentiels, toutes les réservations, statistiques de la plateforme |
| Organisateur (vérifié) | `organisateur@eventn.tn` | `/espace-organisateur` | 5 événements (tech, sport, volontariat, salon), réservations dont une payée, un billet scanné + un doublon refusé, missions et 3 candidatures à traiter |
| Organisateur | `festival@eventn.tn` | `/espace-organisateur` | 4 événements (festivals, concerts, culture) — ne voit rien de l'autre organisateur |
| Participant | `participant@eventn.tn` | `/decouvrir` | 3 billets (dont un déjà scanné), une candidature acceptée |
| Participant (bénévole) | `benevole@eventn.tn` | `/decouvrir` | 2 billets, 2 candidatures en attente |

**Mots de passe** : générés aléatoirement (forts, uniques par compte) et écrits **uniquement** dans
`agregateur-evenements-main/COMPTES_DEMO.local.md` — fichier local ignoré par git, à ne pas partager.

Créer / régénérer les comptes (le backend peut tourner en même temps) :

```powershell
cd agregateur-evenements-main
.\scripts\comptes-demo.ps1
```

Chaque exécution **remplace les mots de passe** (les anciens et les sessions ouvertes deviennent invalides).
L'activité n'est créée qu'une fois. En production : ne pas exécuter cette commande (ou supprimer ces comptes).

---

## 1. Navigation

| | Visiteur | Participant | Organisateur | Administrateur |
|---|---|---|---|---|
| **Menu principal** | Découvrir · Carte Interactive · Missions Bénévoles · Billetterie & QR | Découvrir · Carte Interactive · Missions Bénévoles · Billetterie & QR | Découvrir · Carte Interactive · Billetterie & QR · Espace Organisateur | Découvrir · Carte Interactive · Espace Organisateur · Administration |
| **Bouton du header** | Organiser un Événement (→ connexion) | Devenir Organisateur | Créer un Événement | Créer un Événement |
| **Sous le nom** | — | Participant | Organisateur | Administrateur |
| **Menu du compte** | (bouton Connexion) | Mon profil · Mes billets · Mes missions bénévoles · Devenir organisateur · Déconnexion | Mon profil · Tableau de bord · Contrôle d'accès · Gestion bénévoles · Mes billets · Déconnexion | Mon profil · Administration · Espace organisateur · Contrôle d'accès · Déconnexion |
| **Barre latérale** (Espace Organisateur) | — | — | Tableau de Bord · Contrôle d'Accès QR · Gestion Bénévoles · Retour Portail Public | idem + Administration |

---

## 2. Visiteur (non connecté)

| Page | Ce qu'il peut faire |
|---|---|
| `/decouvrir` | Rechercher, filtrer (gouvernorat, catégorie, prix), trier ; voir l'événement à la une et les chiffres de la plateforme |
| `/evenements/:id` | Consulter le détail, les places restantes |
| `/carte-interactive` | Explorer les événements par région et par catégorie sur la carte |
| `/volontariat` | Voir les missions ouvertes |
| `/connexion` | Se connecter, créer un compte, « Mot de passe oublié ? » |
| `/mot-de-passe-oublie`, `/reinitialiser-mot-de-passe`, `/verifier-email` | Liens reçus par e-mail |

Toute action (réserver, postuler, page protégée) **redirige vers la connexion**, puis ramène sur la page demandée.

## 3. Participant (`USER`)

Tout ce que fait le visiteur, plus :

| Page | Ce qu'il peut faire |
|---|---|
| `/evenements/:id`, `/decouvrir` | **Réserver** 1 à 10 places (capacité vérifiée par le serveur) |
| `/billetterie-qr` | Voir ses billets et leur **QR code signé**, imprimer, **annuler** avant l'événement (si non scanné) |
| `/volontariat` | **Postuler** à une mission, suivre ses candidatures (en attente / acceptée / refusée), **retirer** une candidature |
| `/profil-utilisateur` | Modifier nom et organisation, **changer son mot de passe**, renvoyer l'e-mail de confirmation, voir ses compteurs |
| `/espace-organisateur`, `/creer-un-evenement` | Écran « Devenir organisateur » (un clic) |

**Ne peut pas** : créer ou modifier un événement, scanner un billet, voir les données d'un autre utilisateur, accéder à `/admin` (le serveur répond 403).

## 4. Organisateur (`ORGANIZER`)

Tout ce que fait le participant, plus — **uniquement sur ses propres événements** :

| Page | Ce qu'il peut faire |
|---|---|
| `/espace-organisateur` (tableau de bord) | Statistiques réelles : revenu (réservé / encaissé / évolution 30 j), billets vendus, places restantes, scans, bénévoles, taux de remplissage, ventes par région, événement phare |
| ↳ Gestion des événements | Créer, **modifier**, **publier / dépublier**, supprimer (refusé s'il y a des réservations) ; ouvrir les **réservations** d'un événement et **marquer un paiement comme reçu** |
| `/creer-un-evenement`, `/evenements/:id/modifier` | Formulaire complet (catégorie, lieu, dates, prix, jauge, image) ; **créer un nouveau lieu** avec coordonnées GPS |
| `/espace-organisateur/controle-acces` | **Valider les billets** (code saisi ou contenu du QR collé) ; doublons, faux QR et billets annulés refusés ; journal des scans |
| `/espace-organisateur/benevoles` | **Publier, modifier, fermer, supprimer** des missions ; **accepter / refuser / réaffecter** les candidatures (quota respecté) |

**Ne peut pas** : modifier l'événement d'un autre organisateur, voir ses réservations, ses scans ou ses candidatures (403 / « billet inconnu »), modérer, gérer les utilisateurs ou les référentiels.

## 5. Administrateur (`ADMIN`)

Tout ce que fait l'organisateur, **sur tous les événements**, plus `/admin` :

| Onglet | Ce qu'il peut faire |
|---|---|
| Statistiques | Chiffres de toute la plateforme : utilisateurs, événements, réservations, revenu, scans, volontariat |
| Utilisateurs | Rechercher, filtrer par rôle, **changer le rôle**, **suspendre / réactiver** (déconnexion immédiate), **vérifier un organisateur** (badge « Organisateur vérifié ») |
| Modération | **Approuver / rejeter** un événement (un événement rejeté disparaît du public) |
| Réservations | Suivi de toutes les réservations (statut, paiement, billet scanné) |
| Catégories · Lieux · Sources | Ajouter, **modifier**, supprimer (refusé si l'élément est utilisé) |

Garde-fous : un administrateur ne peut ni se retirer ses droits ni suspendre son propre compte, et il reste toujours au moins un administrateur actif.

---

## 6. Ce que vérifie le serveur pour chaque rôle

| Contrôle | Réponse |
|---|---|
| Pas de session / session expirée ou révoquée | `401` → le front déconnecte et renvoie vers la connexion |
| Compte suspendu | `403` à la connexion ; sessions existantes révoquées |
| Route organisateur appelée par un participant | `403` « Accès réservé aux organisateurs » |
| Route `/admin/*` appelée par un non-admin | `403` « Accès réservé aux administrateurs » |
| Ressource d'un autre organisateur | `403` (événements, missions, candidatures) ou `404` (réservations, billets : aucune fuite d'information) |
