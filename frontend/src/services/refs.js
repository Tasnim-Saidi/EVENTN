// Donnees de reference (categories, lieux avec coordonnees GPS, sources) : toujours lues depuis l'API / MySQL.
// Aucune valeur de repli : si l'API echoue, l'appelant affiche un etat d'erreur.
import { api } from './api.js';

let cache = null;

export function chargerRefs(forcer = false) {
  if (!cache || forcer) {
    cache = Promise.all([api.get('/categories'), api.get('/lieux'), api.get('/sources')])
      .then(([categories, lieux, sources]) => ({ categories, lieux, sources }))
      .catch((err) => { cache = null; throw err; }); // ne pas memoriser un echec
  }
  return cache;
}

// ---- Ecriture des referentiels ----
// type : 'categories' | 'lieux' | 'sources'. Lieux : creation ouverte aux organisateurs ; le reste est reserve a l'admin.
// Chaque ecriture vide le cache pour que les formulaires voient la nouvelle valeur.
const invalider = (r) => { cache = null; return r; };
export const referentiel = {
  creer: (type, corps) => api.post(`/${type}`, corps).then(invalider),
  modifier: (type, id, corps) => api.put(`/${type}/${id}`, corps).then(invalider),
  supprimer: (type, id) => api.delete(`/${type}/${id}`).then(invalider),
};

export const ICONES_CATEGORIE = {
  concert: { icone: 'nightlife', couleur: 'text-primary-container' },
  festival: { icone: 'nightlife', couleur: 'text-primary-container' },
  conference: { icone: 'terminal', couleur: 'text-secondary' },
  conférence: { icone: 'terminal', couleur: 'text-secondary' },
  hackathon: { icone: 'terminal', couleur: 'text-secondary' },
  sport: { icone: 'sports_soccer', couleur: 'text-tertiary' },
  volontariat: { icone: 'volunteer_activism', couleur: 'text-tertiary' },
  culture: { icone: 'theater_comedy', couleur: 'text-tertiary' },
};
export function iconeCategorie(nom = '') {
  return ICONES_CATEGORIE[nom.toLowerCase()] ?? { icone: 'event', couleur: 'text-tertiary' };
}
