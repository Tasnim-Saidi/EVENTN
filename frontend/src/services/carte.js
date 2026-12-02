// Carte interactive : transforme les evenements de l'API (lieu.latitude / lieu.longitude) en points et en fiches.
import { distanceKm, TUNIS_CENTRE } from '../data/events.js';
import { heure } from './evenements.js';
import { rubrique } from './accueil.js';

// Teinte du point selon la rubrique (cf. legende de la carte)
const TONES = { music: 'primary', gaming: 'primary', tech: 'secondary', business: 'secondary', volontariat: 'tertiary', sport: 'tertiary' };

const JOURS = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
const MOIS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

// Filtres de la barre de categories
export const FILTRES_CATEGORIE = {
  all: () => true,
  weekend: (e) => [0, 5, 6].includes(e.debut.getDay()),
  gratuit: (e) => e.gratuit || rubrique(e) === 'volontariat',
  tech: (e) => ['tech', 'business'].includes(rubrique(e)),
  concerts: (e) => ['music', 'gaming'].includes(rubrique(e)),
};

export function compteurs(evenements) {
  return Object.fromEntries(Object.entries(FILTRES_CATEGORIE).map(([id, f]) => [id, evenements.filter(f).length]));
}

/**
 * Un point par ville (coordonnees du premier lieu geolocalise de la ville). `evenements` = evenements adaptes (services/evenements.js).
 * Retourne [{ id, nom, detail, region, coord:[lon,lat], tone, label, compact, events:[...] }].
 */
export function construirePoints(evenements) {
  const parLieu = new Map();
  for (const e of evenements) {
    const { latitude, longitude } = e.lieu;
    if (latitude == null || longitude == null) continue;
    if (!parLieu.has(e.lieu.ville)) parLieu.set(e.lieu.ville, { lieu: e.lieu, events: [] });
    parLieu.get(e.lieu.ville).events.push(e);
  }
  const points = [...parLieu.values()].map(({ lieu, events }) => {
    events.sort((a, b) => a.debut - b.debut);
    const n = events.length;
    return {
      id: lieu.ville,
      nom: lieu.ville,
      detail: n > 1 ? `${n} événements • ${events[0].titre}` : events[0].titre,
      region: lieu.region || 'all',
      coord: [Number(lieu.longitude), Number(lieu.latitude)],
      tone: TONES[rubrique(events[0])] ?? 'tertiary',
      label: { dx: 0, dy: 0 },
      compact: false,
      events,
    };
  });
  // Points tres proches (ex. Tunis / Carthage / Sidi Bou Said) : etiquettes compactes decalees pour rester lisibles
  points.sort((a, b) => b.coord[1] - a.coord[1]);
  points.forEach((p, i) => {
    const voisins = points.slice(0, i).filter((q) => distanceKm(p.coord, q.coord) < 12).length;
    if (voisins > 0) {
      p.compact = true;
      p.label = { dx: 6, dy: -17 * voisins };
    }
  });
  return points;
}

// Fiche du panneau lateral pour un point : l'evenement a venir le plus proche de ce lieu
export function fiche(point, tousLesPoints) {
  const ev = point.events[0];
  const d = ev.debut;
  const pct = ev.jauge ? Math.min(100, Math.round((ev.reservees / ev.jauge) * 100)) : 0;
  const plusPopulaire = tousLesPoints.flatMap((p) => p.events).reduce((m, e) => (e.reservees > (m?.reservees ?? 0) ? e : m), null);
  const km = Math.round(distanceKm(TUNIS_CENTRE, point.coord));

  const proches = tousLesPoints
    .flatMap((p) => p.events.map((e) => ({ p, e, km: distanceKm(point.coord, p.coord) })))
    .filter(({ e }) => e.id !== ev.id)
    .sort((a, b) => a.km - b.km)
    .slice(0, 2)
    .map(({ p, e, km: dist }) => ({
      id: e.id,
      icone: 'location_on',
      couleur: 'text-tertiary',
      titre: e.titre,
      sous: `${p.nom} • ${dist.toFixed(1)} km`,
      badge: e.gratuit ? 'Gratuit' : `${Math.round(e.prix)} TND`,
      gratuit: e.gratuit,
    }));

  return {
    id: ev.id,
    titre: ev.titre,
    lieu: `${ev.lieu.nom}, ${ev.lieu.ville}`,
    badge: ev.categorie.nom,
    tendance: plusPopulaire && plusPopulaire.id === ev.id ? 'Tendance #1' : null,
    date: {
      jour: `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`,
      horaire: ev.fin ? `${heure(d)} — ${heure(ev.fin)}` : heure(d),
    },
    proximite: { km: `${km} km de vous`, depuis: 'Depuis Tunis Centre' },
    capacite: {
      pct,
      valides: `${ev.reservees} réservée${ev.reservees > 1 ? 's' : ''}`,
      restantes: ev.restantes <= 0 ? 'Complet' : pct >= 85 ? `Dernières ${ev.restantes} places disponibles` : `${ev.restantes} places disponibles`,
      alerte: ev.restantes > 0 && pct >= 85,
    },
    prix: { montant: ev.prix.toFixed(3), pass: ev.gratuit ? 'Pass Participant' : 'Pass Standard' },
    imageUrl: ev.imageUrl,
    proches,
    voirTous: point.events.length + proches.length,
  };
}
