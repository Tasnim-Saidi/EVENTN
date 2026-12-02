// Aides d'interface : compte a rebours, ajout au calendrier, partage, itineraire.

const JOUR = 86400000;
const minuit = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

/**
 * Libelle relatif d'un evenement : { texte, ton } avec ton = 'live' | 'bientot' | 'futur' | 'passe'.
 * Ex. « En cours », « Aujourd'hui • 20:00 », « Demain », « Dans 4 jours », « Dans 3 semaines », « Terminé ».
 */
export function compteARebours(debut, fin) {
  const maintenant = Date.now();
  const finEff = (fin ?? new Date(debut.getTime() + 6 * 3600000)).getTime();
  if (finEff < maintenant) return { texte: 'Terminé', ton: 'passe' };
  if (debut.getTime() <= maintenant) return { texte: 'En cours', ton: 'live' };
  const jours = Math.round((minuit(debut) - minuit(new Date())) / JOUR);
  const h = debut.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (jours === 0) return { texte: `Aujourd'hui • ${h}`, ton: 'bientot' };
  if (jours === 1) return { texte: `Demain • ${h}`, ton: 'bientot' };
  if (jours < 7) return { texte: `Dans ${jours} jours`, ton: 'bientot' };
  if (jours < 30) return { texte: `Dans ${Math.round(jours / 7)} semaine${Math.round(jours / 7) > 1 ? 's' : ''}`, ton: 'futur' };
  return { texte: `Dans ${Math.round(jours / 30)} mois`, ton: 'futur' };
}

// Classes du badge de compte a rebours (ecrites en entier pour Tailwind)
export const TON_BADGE = {
  live: 'bg-primary-container text-on-primary',
  bientot: 'bg-tertiary-container text-on-tertiary',
  futur: 'bg-surface-container-high text-on-surface',
  passe: 'bg-surface-container-high text-on-surface-variant',
};

/** Niveau de remplissage : { pct, alerte, complet, libelle } pour les badges « Dernières places » / « Complet ». */
export function remplissage(reservees, jauge) {
  const pct = jauge ? Math.min(100, Math.round((reservees / jauge) * 100)) : 0;
  const restantes = Math.max(0, (jauge ?? 0) - reservees);
  if (jauge && restantes === 0) return { pct, complet: true, alerte: true, restantes, libelle: 'Complet' };
  if (pct >= 80) return { pct, complet: false, alerte: true, restantes, libelle: `Dernières places (${restantes})` };
  return { pct, complet: false, alerte: false, restantes, libelle: null };
}

// ---- Ajout au calendrier (.ics) ----
const ics = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const echapper = (t = '') => t.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/[,;]/g, (c) => `\\${c}`);

export function telechargerIcs({ id, titre, description, debut, fin, lieu }) {
  const finEff = fin ?? new Date(debut.getTime() + 2 * 3600000);
  const contenu = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//EVENTN Tunisie//FR', 'BEGIN:VEVENT',
    `UID:eventn-${id}@eventn.tn`, `DTSTAMP:${ics(new Date())}`, `DTSTART:${ics(debut)}`, `DTEND:${ics(finEff)}`,
    `SUMMARY:${echapper(titre)}`, `LOCATION:${echapper(lieu)}`,
    `DESCRIPTION:${echapper(`${description ?? ''}\n${window.location.origin}/evenements/${id}`)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  const url = URL.createObjectURL(new Blob([contenu], { type: 'text/calendar;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `${titre.replace(/[^\w-]+/g, '-').slice(0, 50)}.ics` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ---- Partage : feuille de partage native (mobile) sinon copie du lien ----
export async function partager({ titre, url }) {
  if (navigator.share) {
    try { await navigator.share({ title: titre, url }); return 'partage'; } catch { return 'annule'; }
  }
  await navigator.clipboard?.writeText(url);
  return 'copie';
}

// ---- Itineraire Google Maps (coordonnees si connues, sinon adresse) ----
export function lienItineraire(lieu) {
  const cible = lieu.latitude != null && lieu.longitude != null
    ? `${lieu.latitude},${lieu.longitude}`
    : [lieu.nom, lieu.adresse, lieu.ville, 'Tunisie'].filter(Boolean).join(', ');
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(cible)}`;
}
