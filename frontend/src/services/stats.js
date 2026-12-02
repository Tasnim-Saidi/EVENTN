// Statistiques calculees par le backend a partir de MySQL.
import { api } from './api.js';

// { villes, evenements, ajoutes, billets, benevoles } : bandeau de la page Decouvrir
export const statsPubliques = () => api.get('/statistiques/publiques');

// Tableau de bord de l'organisateur connecte (voir StatsDAO.organisateur)
export const statsOrganisateur = () => api.get('/organisateur/statistiques');

// Administration
export const statsPlateforme = () => api.get('/admin/statistiques');
