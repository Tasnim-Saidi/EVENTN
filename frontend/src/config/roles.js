// Interfaces par role : SOURCE UNIQUE de ce que chaque profil voit dans la navigation.
// Le masquage cote front n'est qu'un confort : chaque route est re-verifiee par le backend (401 / 403).
//
//  VISITEUR  : non connecte           -> decouvrir, carte, missions (lecture), detail d'evenement
//  USER      : participant            -> + reserver, billets QR, postuler aux missions, profil
//  ORGANIZER : organisateur           -> + creer / gerer ses evenements, reservations, scans, benevoles, statistiques
//  ADMIN     : administrateur         -> + utilisateurs, moderation, referentiels, suivi global (et tout ce que fait un organisateur)

export const ROLES = {
  VISITEUR: 'VISITEUR',
  USER: 'USER',
  ORGANIZER: 'ORGANIZER',
  ADMIN: 'ADMIN',
};

export const LIBELLES_ROLE = {
  VISITEUR: 'Visiteur',
  USER: 'Participant',
  ORGANIZER: 'Organisateur',
  ADMIN: 'Administrateur',
};

export const roleDe = (utilisateur) => utilisateur?.role ?? ROLES.VISITEUR;

// Page d'accueil apres connexion (si l'utilisateur n'arrivait pas d'une page protegee)
export const ACCUEIL_ROLE = {
  VISITEUR: '/decouvrir',
  USER: '/decouvrir',
  ORGANIZER: '/espace-organisateur',
  ADMIN: '/admin',
};

// Menu principal (toujours 4 entrees : la pastille animee du design reste identique)
const NAV = {
  decouvrir: ['/decouvrir', 'Découvrir'],
  carte: ['/carte-interactive', 'Carte Interactive'],
  missions: ['/volontariat', 'Missions Bénévoles'],
  billets: ['/billetterie-qr', 'Billetterie & QR'],
  organisateur: ['/espace-organisateur', 'Espace Organisateur'],
  admin: ['/admin', 'Administration'],
};

export const MENU_PRINCIPAL = {
  VISITEUR: [NAV.decouvrir, NAV.carte, NAV.missions, NAV.billets],
  USER: [NAV.decouvrir, NAV.carte, NAV.missions, NAV.billets],
  ORGANIZER: [NAV.decouvrir, NAV.carte, NAV.billets, NAV.organisateur],
  ADMIN: [NAV.decouvrir, NAV.carte, NAV.organisateur, NAV.admin],
};

// Bouton d'action du header
export const ACTION_PRINCIPALE = {
  VISITEUR: { to: '/creer-un-evenement', icone: 'add_circle', label: 'Organiser un Événement' }, // -> connexion
  USER: { to: '/espace-organisateur', icone: 'badge', label: 'Devenir Organisateur' }, // -> ecran "Devenir organisateur"
  ORGANIZER: { to: '/creer-un-evenement', icone: 'add_circle', label: 'Créer un Événement' },
  ADMIN: { to: '/creer-un-evenement', icone: 'add_circle', label: 'Créer un Événement' },
};

// Menu du compte (avatar)
export const MENU_COMPTE = {
  USER: [
    { to: '/profil-utilisateur', icone: 'person', label: 'Mon profil' },
    { to: '/billetterie-qr', icone: 'confirmation_number', label: 'Mes billets' },
    { to: '/volontariat', icone: 'volunteer_activism', label: 'Mes missions bénévoles' },
    { to: '/espace-organisateur', icone: 'badge', label: 'Devenir organisateur' },
  ],
  ORGANIZER: [
    { to: '/profil-utilisateur', icone: 'person', label: 'Mon profil' },
    { to: '/espace-organisateur', icone: 'dashboard', label: 'Tableau de bord' },
    { to: '/espace-organisateur/controle-acces', icone: 'qr_code_scanner', label: "Contrôle d'accès" },
    { to: '/espace-organisateur/benevoles', icone: 'group', label: 'Gestion bénévoles' },
    { to: '/billetterie-qr', icone: 'confirmation_number', label: 'Mes billets' },
  ],
  ADMIN: [
    { to: '/profil-utilisateur', icone: 'person', label: 'Mon profil' },
    { to: '/admin', icone: 'admin_panel_settings', label: 'Administration' },
    { to: '/espace-organisateur', icone: 'dashboard', label: 'Espace organisateur' },
    { to: '/espace-organisateur/controle-acces', icone: 'qr_code_scanner', label: "Contrôle d'accès" },
  ],
};
