import { api, qs } from './api.js';
import { iconeCategorie } from './refs.js';

// ---------- Adaptation backend -> modele d'affichage ----------
// Le backend renvoie deja categorie / lieu / source imbriques, la capacite et les places reservees.
export function adapter(e) {
  const categorie = e.categorie ?? { id: e.categorieId, nom: 'Événement' };
  const lieu = e.lieu ?? { id: e.lieuId, nom: `Lieu #${e.lieuId}`, ville: 'Tunisie', adresse: '' };
  return {
    id: e.id,
    titre: e.titre,
    description: e.description ?? '',
    debut: new Date(e.dateDebut),
    fin: e.dateFin ? new Date(e.dateFin) : null,
    prix: Number(e.prix) || 0,
    gratuit: !(Number(e.prix) > 0),
    lienExterne: e.lienExterne,
    imageUrl: e.imageUrl || null,
    categorie,
    lieu: { ...lieu, adresse: lieu.adresse ?? '' },
    source: e.source,
    jauge: e.capacite,
    reservees: e.placesReservees ?? 0,
    restantes: e.placesRestantes ?? 0,
    scannees: e.placesScannees ?? 0,
    postes: e.postesBenevoles ?? 0,
    organisateurId: e.organisateurId ?? null,
    organisateurNom: e.organisateurNom ?? null,
    publie: e.publie !== false,
    moderation: e.moderation ?? 'APPROUVE',
    createdAt: e.createdAt,
    visuel: iconeCategorie(categorie.nom),
    brut: e,
  };
}

// Catalogue public : evenements publies et a venir (le filtrage par rubrique reste cote page).
// Retourne { evenements, total }.
export async function listerEvenements(params = {}) {
  const page = await api.get(`/evenements${qs({ taille: 200, aVenir: true, tri: 'date', ...params })}`);
  return { evenements: page.elements.map(adapter), total: page.total };
}

// Evenements de l'organisateur connecte (tous statuts) : GET /organisateur/evenements
export async function listerMesEvenements(params = {}) {
  const page = await api.get(`/organisateur/evenements${qs({ taille: 100, tri: '-date', ...params })}`);
  return { evenements: page.elements.map(adapter), total: page.total };
}

export async function obtenirEvenement(id) {
  return adapter(await api.get(`/evenements/${id}`));
}

// Detail : leve ApiError 404 si l'evenement n'existe pas (ou n'est pas visible)
export async function trouverEvenement(id) {
  return { evenement: await obtenirEvenement(id) };
}

export async function creerEvenement(payload) {
  return adapter(await api.post('/evenements', payload));
}
export async function modifierEvenement(id, payload) {
  return adapter(await api.put(`/evenements/${id}`, payload));
}
export const supprimerEvenement = (id) => api.delete(`/evenements/${id}`);
export const publierEvenement = async (id, publie) => adapter(await api.patch(`/evenements/${id}/publication`, { publie }));

// ---------- Formatage ----------
const MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'short' });
export const jourMois = (d) => ({ jour: String(d.getDate()).padStart(2, '0'), mois: MOIS.format(d).replace('.', '').toUpperCase() });
export const dateLongue = (d) =>
  new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(d);
export const heure = (d) => new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(d);
export const prixTexte = (e) => (e.gratuit ? 'Gratuit' : `${e.prix.toFixed(3)} TND`);

// Date -> valeur d'un <input type="datetime-local"> (yyyy-MM-ddTHH:mm, heure locale)
export function versInputLocal(d) {
  if (!d) return '';
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

// Valeur pour <input type="datetime-local"> -> "yyyy-MM-ddTHH:mm:ss" attendu par le backend
export const versIsoLocal = (v) => (v && v.length === 16 ? `${v}:00` : v || null);
