import { useMemo, useState } from 'react';
import TunisiaMap from '../components/map/TunisiaMap.jsx';
import EventDrawer from '../components/EventDrawer.jsx';
import { CATEGORIES, REGIONS, VUES } from '../data/events.js';
import { useEvenements } from '../hooks/useEvenements.js';
import { FILTRES_CATEGORIE, compteurs, construirePoints, fiche } from '../services/carte.js';

const REGION_ACTIF = 'px-space-md py-1 rounded-full font-label-md text-label-md bg-surface-container-highest text-on-surface font-semibold shadow-sm transition-all';
const REGION_INACTIF = 'px-space-md py-1 rounded-full font-label-md text-label-md text-on-surface-variant hover:text-on-surface transition-all';
const VUE_BASE = 'flex items-center gap-1.5 px-space-md py-1.5 rounded-lg font-label-md text-label-md transition-all';
const VUE_ACTIF = `${VUE_BASE} bg-tertiary text-on-tertiary shadow-[0_0_14px_#4cd7f6]`;
const VUE_INACTIF = `${VUE_BASE} text-on-surface-variant hover:text-on-surface hover:bg-surface-container`;
const CHIP_BASE = 'shrink-0 flex items-center gap-1.5 px-space-md py-1 rounded-full font-label-md text-label-md transition-all';
const CHIP_ACTIF = `${CHIP_BASE} bg-tertiary-container text-on-tertiary font-bold shadow-[0_0_12px_#4cd7f6]`;
const CHIP_INACTIF = `${CHIP_BASE} bg-surface-container text-on-surface hover:bg-surface-container-high`;

export default function CarteInteractive() {
  const [region, setRegion] = useState('all');
  const [vue, setVue] = useState('spatial');
  const [categorie, setCategorie] = useState('all');
  const [selectedId, setSelectedId] = useState(null);

  // Evenements a venir (GET /evenements) -> points geolocalises (lieu.latitude / lieu.longitude)
  const { evenements, chargement, erreur, recharger } = useEvenements();
  const nombres = useMemo(() => compteurs(evenements), [evenements]);
  const points = useMemo(() => construirePoints(evenements.filter(FILTRES_CATEGORIE[categorie])), [evenements, categorie]);
  const visibles = points.filter((p) => region === 'all' || p.region === region);
  // le point choisi s'il est encore affiche, sinon le premier point visible
  const actif = visibles.find((p) => p.id === selectedId) ?? [...visibles].sort((a, b) => a.events[0].debut - b.events[0].debut)[0] ?? null;
  const ficheActive = useMemo(() => (actif ? fiche(actif, points) : null), [actif, points]);

  return (
    <div className="flex flex-col w-full">
      {/* Barre de filtres */}
      <div className="page py-space-md flex flex-col gap-space-md bg-surface-container-lowest">
        <div className="flex flex-wrap items-center justify-between gap-space-md">
          <div className="flex items-center gap-space-sm flex-wrap">
            <span className="font-label-sm text-label-sm uppercase tracking-widest text-tertiary flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-tertiary animate-ping" />
              Radar Live Tunisie
            </span>
            <div className="flex items-center bg-surface-container p-1 rounded-full">
              {REGIONS.map((r) => (
                <button key={r.id} onClick={() => setRegion(r.id)} className={region === r.id ? REGION_ACTIF : REGION_INACTIF}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-space-xs bg-surface-container-low p-1 rounded-xl">
            {VUES.map((v) => (
              <button key={v.id} onClick={() => setVue(v.id)} className={vue === v.id ? VUE_ACTIF : VUE_INACTIF}>
                <span className="material-symbols-outlined text-sm">{v.icon}</span>
                {v.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-space-xs overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button key={c.id} onClick={() => setCategorie(c.id)} className={categorie === c.id ? CHIP_ACTIF : CHIP_INACTIF}>
              <span className={`material-symbols-outlined text-sm ${categorie === c.id ? '' : c.iconColor}`}>{c.icon}</span>
              {c.label} ({nombres[c.id] ?? 0})
            </button>
          ))}
        </div>
      </div>

      {/* Carte + panneau lateral */}
      <div className="relative w-full flex-1 min-h-[750px] overflow-hidden bg-surface-container-lowest flex flex-col xl:flex-row">
        <div className="absolute inset-0 pointer-events-none opacity-20">
          <div className="w-full h-full" style={{ backgroundImage: 'radial-gradient(circle at 1px 1px, rgba(76, 215, 246, 0.25) 1px, transparent 0)', backgroundSize: '32px 32px' }} />
        </div>
        <div className="absolute top-12 left-1/4 w-96 h-96 rounded-full bg-secondary-container/20 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-10 right-1/3 w-80 h-80 rounded-full bg-tertiary-container/30 blur-[110px] pointer-events-none" />

        <TunisiaMap hotspots={points} region={region} selectedId={actif?.id} onSelect={setSelectedId} />
        <EventDrawer fiche={ficheActive} chargement={chargement} erreur={erreur} onRetry={recharger} />
      </div>
    </div>
  );
}
