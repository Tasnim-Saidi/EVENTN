# EVENTN Tunisie — Front React

Front unique (React 18 + Vite + Tailwind 3) : **Découvrir**, **Carte interactive**, **Billetterie & QR**,
**Volontariat**, **Espace Organisateur**, **Administration**. Il est entièrement branché sur le backend Java
`agregateur-evenements` (port 8081) : plus aucune donnée de démonstration ni de `localStorage` métier.

## Lancer

```bash
npm install
cp .env.example .env     # VITE_API_PROXY_TARGET=http://localhost:8081
npm run dev              # http://localhost:5173
npm run build            # production -> dist/
```

1. Démarrer MySQL, puis le backend (voir le README du backend) : il crée / migre la base tout seul.
2. `npm run dev` : le front appelle `/api/*`, Vite retire le préfixe `/api` et relaie vers le backend (pas de CORS en dev).
3. En production : servir `dist/` et router `/api` vers le backend (reverse proxy), ou définir `VITE_API_BASE_URL`
   (l'URL de l'API doit alors figurer dans `CORS_ORIGINS` du backend).

Si le backend est arrêté, les pages affichent un **état d'erreur avec bouton « Réessayer »** (jamais de données factices).

## Pages et données

| Route | Accès | Source |
|---|---|---|
| `/decouvrir` | public | `GET /evenements`, `GET /statistiques/publiques` |
| `/evenements/:id` | public | `GET /evenements/{id}` ; réservation : `POST /reservations` |
| `/carte-interactive` | public | `GET /evenements` (lieux avec latitude / longitude / région) |
| `/volontariat` | public (postuler : connecté) | `GET /missions`, `POST /missions/{id}/candidatures`, `GET /candidatures/moi` |
| `/billetterie-qr` | connecté | `GET /reservations/moi`, `DELETE /reservations/{id}` ; le QR encode le contenu **signé par le serveur** |
| `/profil-utilisateur` | connecté | `GET /auth/moi`, compteurs réservations / candidatures |
| `/connexion`, `/mot-de-passe-oublie`, `/reinitialiser-mot-de-passe`, `/verifier-email` | public | `/auth/*` |
| `/creer-un-evenement`, `/evenements/:id/modifier` | organisateur | `POST` / `PUT /evenements` |
| `/espace-organisateur` (+ `/controle-acces`, `/benevoles`) | organisateur | `/organisateur/*`, `/billets/scan`, `/missions`, `/candidatures` |
| `/admin` | administrateur | `/admin/*`, `/categories` |

Chaque rôle (visiteur, participant, organisateur, administrateur) a sa propre navigation, définie dans
`src/config/roles.js` : voir **[ROLES.md](ROLES.md)** pour le détail des interfaces et des droits de chaque rôle.

Un participant qui ouvre une page organisateur voit un bandeau « Devenir organisateur » (`POST /auth/devenir-organisateur`).
Les rôles sont **toujours revérifiés par le serveur** : le masquage côté front n'est qu'un confort d'affichage.

## Structure

```
src/
  services/   api.js (fetch + Bearer + erreurs), auth.js, evenements.js, refs.js, billets.js, volontariat.js,
              stats.js, accueil.js (cartes / filtres de Découvrir), carte.js (points de la carte)
  context/    AuthContext (session vérifiée via GET /auth/moi, rôles), ToastContext
  hooks/      useEvenements, useAsync (chargement / erreur / rechargement), useReservation
  pages/      Decouvrir, EvenementDetail, CarteInteractive, Billetterie, Volontariat, Profil, Connexion, CompteLiens,
              CreerEvenement, ModifierEvenement, organisateur/*, admin/Admin
  components/ home/, dashboard/, map/, common/ (Etat, EventForm, RequireAuth, RequireOrganisateur, RequireAdmin…)
```

## Comportements transverses

- Jeton de session dans `localStorage` (`eventn.token`) envoyé en `Authorization: Bearer` ; sur **401**, déconnexion
  automatique (session expirée, révoquée ou compte suspendu). Seul le profil public est mis en cache pour l'affichage.
- Chargement, état vide et erreur sur chaque liste ; erreurs du serveur (« Cet événement est complet. », « La mission est
  déjà complète. »…) affichées telles quelles dans les notifications.
- Le design n'a pas été modifié : mêmes composants, classes Tailwind et animations. Ajouts fonctionnels minimes :
  lien « Mot de passe oublié ? », champ « Image (URL) » du formulaire d'événement, bouton publier / dépublier, formulaire de
  mission, pages Volontariat / Administration / liens d'e-mail (mêmes styles).
