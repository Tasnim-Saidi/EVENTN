// Adaptateur "evenement API -> carte du design Decouvrir".
// Le design d'origine decrit chaque carte avec des classes Tailwind completes (palette par rubrique) ;
// on choisit la palette selon la categorie et les mots-cles de l'evenement.
import assets from '../data/assets.js';
import { dateLongue, heure } from './evenements.js';
import { compteARebours, remplissage } from './partage.js';

// ---------- Rubriques ----------
export const PUCES = [
  { id: 'all', label: 'Tous' },
  { id: 'tech', label: 'Tech & IA' },
  { id: 'music', label: 'Concerts & Festivals' },
  { id: 'volontariat', label: 'Missions Citoyennes' },
  { id: 'business', label: 'Startups & Écoles' },
  { id: 'sport', label: 'Sport' },
];

const MOTS = [
  ['gaming', ['gaming', 'e-sport', 'esport', 'jeu vidéo', 'jeux vidéo', 'gamedev']],
  ['volontariat', ['bénévol', 'benevol', 'volontaire', 'volontariat', 'mission citoyenne', 'écolog', 'ecolog', 'nettoyage']],
  ['business', ['startup', 'forum', 'carrière', 'carriere', 'école', 'ecole', 'salon', 'université', 'universite']],
  ['tech', ['hackathon', 'tech', 'robot', 'intelligence', ' ia ', 'code', 'coding', 'summit']],
  ['music', ['festival', 'concert', 'jazz', 'dj ', 'musique', 'électro', 'electro', 'soirée']],
];

export function rubrique(e) {
  const texte = ` ${e.titre} ${e.description} `.toLowerCase();
  for (const [id, mots] of MOTS) if (mots.some((m) => texte.includes(m))) return id;
  const cat = e.categorie.nom.toLowerCase();
  if (cat.includes('concert') || cat.includes('festival') || cat.includes('culture')) return 'music';
  if (cat.includes('conf') || cat.includes('hackathon')) return 'tech';
  if (cat.includes('volontariat')) return 'volontariat';
  if (cat.includes('salon')) return 'business';
  if (cat.includes('sport')) return 'sport';
  return 'tech';
}

// Palettes : classes Tailwind ecrites en entier (detection par le JIT), reprises des 6 cartes d'origine
const PALETTES = {
  music: { image: assets.heroStage, hoverShadow: 'hover:shadow-[0_8px_30px_rgba(247,81,161,0.25)]', categoryClass: 'bg-primary-container text-on-primary', dayClass: 'text-primary', pinClass: 'text-primary', titleHoverClass: 'group-hover:text-primary', gaugeValueClass: 'text-primary', gaugeFillClass: 'bg-gradient-to-r from-secondary to-primary-container', buttonClass: 'bg-tertiary hover:bg-tertiary-container text-on-tertiary' },
  tech: { image: assets.cardHackathon, hoverShadow: 'hover:shadow-[0_8px_30px_rgba(76,215,246,0.25)]', categoryClass: 'bg-tertiary-container text-on-tertiary-container', dayClass: 'text-tertiary', pinClass: 'text-tertiary', titleHoverClass: 'group-hover:text-tertiary', gaugeValueClass: 'text-tertiary', gaugeFillClass: 'bg-tertiary', buttonClass: 'bg-surface-bright hover:bg-tertiary hover:text-on-tertiary text-on-surface' },
  volontariat: { image: assets.cardVolunteer, hoverShadow: 'hover:shadow-[0_8px_30px_rgba(210,187,255,0.25)]', categoryClass: 'bg-secondary-container text-on-surface', dayClass: 'text-secondary', pinClass: 'text-secondary', titleHoverClass: 'group-hover:text-secondary', gaugeValueClass: 'text-secondary', gaugeFillClass: 'bg-secondary', buttonClass: 'bg-secondary hover:bg-secondary-fixed-dim text-on-secondary-fixed' },
  gaming: { image: assets.cardGaming, hoverShadow: 'hover:shadow-[0_8px_30px_rgba(247,81,161,0.2)]', categoryClass: 'bg-primary-container text-on-primary', dayClass: 'text-primary', pinClass: 'text-primary', titleHoverClass: 'group-hover:text-primary', gaugeValueClass: 'text-primary', gaugeFillClass: 'bg-gradient-to-r from-secondary to-primary', buttonClass: 'bg-surface-bright hover:bg-primary hover:text-on-primary text-on-surface' },
  sport: { image: assets.cardJazz, hoverShadow: 'hover:shadow-[0_8px_30px_rgba(76,215,246,0.2)]', categoryClass: 'bg-tertiary-container text-on-tertiary-container', dayClass: 'text-tertiary', pinClass: 'text-tertiary', titleHoverClass: 'group-hover:text-tertiary', gaugeValueClass: 'text-tertiary', gaugeFillClass: 'bg-tertiary', buttonClass: 'bg-surface-bright hover:bg-tertiary hover:text-on-tertiary text-on-surface' },
  business: { image: assets.cardForum, hoverShadow: 'hover:shadow-[0_8px_30px_rgba(210,187,255,0.2)]', categoryClass: 'bg-secondary-container text-on-surface', dayClass: 'text-secondary', pinClass: 'text-secondary', titleHoverClass: 'group-hover:text-secondary', gaugeValueClass: 'text-secondary', gaugeFillClass: 'bg-secondary', buttonClass: 'bg-surface-bright hover:bg-secondary hover:text-on-secondary-fixed text-on-surface' },
};

const MOIS_COURT = ['Janv', 'Févr', 'Mars', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc'];
const MOIS_LONG = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

// ---------- Evenement API -> carte ----------
export function versCarte(e) {
  const rub = rubrique(e);
  const p = PALETTES[rub] ?? PALETTES.tech;
  const d = e.debut;
  const vendus = e.reservees; // places reservees (SUM des reservations confirmees, calcule par MySQL)
  const pct = e.jauge ? Math.min(100, Math.round((vendus / e.jauge) * 100)) : 0;
  const venue = `${e.lieu.nom}, ${e.lieu.ville}`;
  return {
    id: e.id,
    rubrique: rub,
    image: { type: 'img', src: e.imageUrl || p.image, alt: e.titre },
    hoverShadow: p.hoverShadow,
    categoryLabel: e.categorie.nom,
    categoryClass: p.categoryClass,
    region: e.lieu.ville,
    regionClass: 'text-tertiary',
    day: String(d.getDate()).padStart(2, '0'),
    month: MOIS_COURT[d.getMonth()],
    dayClass: p.dayClass,
    pinClass: p.pinClass,
    venueLine: venue,
    lieuCourt: e.lieu.ville,
    titleHoverClass: p.titleHoverClass,
    title: e.titre,
    description: e.description || 'Aucune description pour le moment.',
    gaugeLabel: 'Billets réservés',
    gaugeValue: `${vendus} / ${e.jauge} (${pct}%)`,
    gaugeValueClass: p.gaugeValueClass,
    gaugeFillClass: p.gaugeFillClass,
    gaugeWidth: `${pct}%`,
    priceLabel: e.gratuit ? 'Inscription' : 'Pass standard',
    price: e.gratuit
      ? { kind: 'free', note: '(Accès libre)', colorClass: 'text-tertiary' }
      : { kind: 'tnd', amount: e.prix.toFixed(3), colorClass: 'text-on-surface' },
    buttonLabel: e.gratuit ? "S'inscrire" : 'Réserver ma place',
    buttonClass: p.buttonClass,
    dateLongue: dateLongue(d),
    heure: heure(d),
    reservation: { id: e.id, title: e.titre, venue, price: e.prix, date: `${d.getDate()} ${MOIS_LONG[d.getMonth()]} ${d.getFullYear()}`, restantes: e.restantes, evenement: e },
    compte: compteARebours(d, e.fin),
    etat: remplissage(e.reservees, e.jauge),
    brut: e,
  };
}

// ---------- Filtres (recherche + puces) ----------
const VILLES = {
  tunis: ['tunis', 'carthage', 'sidi bou', 'marsa', 'lac'],
  ariana: ['ariana', 'ghazala'],
  ben_arous: ['ben arous', 'rades', 'radès'],
  manouba: ['manouba'],
  sousse: ['sousse', 'kantaoui'],
  sfax: ['sfax'],
  nabeul: ['nabeul', 'hammamet'],
  bizerte: ['bizerte'],
  monastir: ['monastir'],
  medenine: ['médenine', 'medenine', 'djerba'],
  kairouan: ['kairouan'],
  gabes: ['gabès', 'gabes'],
};
const FILTRES_VIDES = { query: '', governorate: 'all', category: 'all', priceMax: 120 };
export const filtresInitiaux = (query = '') => ({ ...FILTRES_VIDES, query });

const estWeekend = (d) => [0, 6].includes(d.getDay());

export function filtrer(cartes, { query, governorate, category, priceMax }, puce) {
  const q = query.trim().toLowerCase();
  return cartes.filter((c) => {
    const e = c.brut;
    if (puce !== 'all' && c.rubrique !== puce) return false;
    if (category !== 'all' && c.rubrique !== category) return false;
    if (governorate !== 'all') {
      const lieu = `${e.lieu.ville} ${e.lieu.nom} ${e.lieu.adresse}`.toLowerCase();
      if (!(VILLES[governorate] ?? [governorate]).some((m) => lieu.includes(m))) return false;
    }
    if (priceMax < 120 && e.prix > priceMax) return false;
    if (!q) return true;
    // Raccourcis du design : "Gratuit", "Ce Week-end", "Certifié" (tous les billets sont des QR verifies)
    if (q === 'gratuit') return e.gratuit;
    if (q === 'ce week-end') return estWeekend(e.debut);
    if (q === 'certifié') return true;
    return `${e.titre} ${e.description} ${e.lieu.nom} ${e.lieu.ville} ${e.categorie.nom}`.toLowerCase().includes(q);
  });
}

// Evenement a la une = le prochain a venir
export function aLaUne(evenements) {
  const futurs = evenements.filter((e) => e.debut.getTime() >= Date.now()).sort((a, b) => a.debut - b.debut);
  return futurs[0] ?? [...evenements].sort((a, b) => b.debut - a.debut)[0] ?? null;
}
