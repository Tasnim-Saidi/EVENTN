// Constantes d'interface de la carte interactive (filtres, vues). Les evenements, lieux et coordonnees
// viennent de l'API (voir services/carte.js) : plus aucune donnee d'evenement n'est ecrite ici.

export const HERO_IMAGE =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuA6afXp3NVoGVUcr91sIQqOosl5V53ttwfKFZVmnB2bwSe3lGL0HS-uSHR4hup46YS8cmBUhcL-rVWFAxM9K5Xt4AZsDYf3bkYlBCw2GRiDhEY2rrJSMcduFL5PR_BP4jl05qQCFGns8SDYG9pLjMb2q-WIOknBvts8cyclKW_RtcXFHMx6wZY5hhQ_II01CxysO-jqt1Ug46YjiMRiFN18EJbRtVGEryOY-MUDx3nb';

// `id` correspond a la colonne lieu.region de la base
export const REGIONS = [
  { id: 'all', label: 'Toute la Tunisie' },
  { id: 'grand-tunis', label: 'Grand Tunis' },
  { id: 'sahel', label: 'Sahel & Centre' },
  { id: 'cap-bon', label: 'Cap Bon' },
  { id: 'sud', label: 'Sud & Djerba' },
];

export const VUES = [
  { id: 'spatial', icon: 'radar', label: 'Carte Spatiale' },
  { id: 'satellite', icon: 'satellite_alt', label: 'Vue Nuit' },
  { id: 'split', icon: 'splitscreen', label: 'Vue Scindée' },
];

// Les compteurs "(n)" sont calcules a partir des evenements reels (voir CarteInteractive)
export const CATEGORIES = [
  { id: 'all', icon: 'grid_view', iconColor: '', label: 'Tout voir' },
  { id: 'weekend', icon: 'event', iconColor: 'text-primary', label: 'Ce Week-end' },
  { id: 'gratuit', icon: 'volunteer_activism', iconColor: 'text-tertiary', label: 'Gratuit & Volontariat' },
  { id: 'tech', icon: 'terminal', iconColor: 'text-secondary', label: 'Tech & Hackathons' },
  { id: 'concerts', icon: 'nightlife', iconColor: 'text-primary-container', label: 'Concerts & Soirées' },
];

// ---------- utilitaires ----------
const RAYON_TERRE_KM = 6371;
export function distanceKm([lon1, lat1], [lon2, lat2]) {
  const rad = (d) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lon2 - lon1) / 2) ** 2;
  return 2 * RAYON_TERRE_KM * Math.asin(Math.sqrt(a));
}

export const TUNIS_CENTRE = [10.18, 36.8];
