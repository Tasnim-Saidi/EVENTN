import { useState } from 'react';
import Hotspot from './Hotspot.jsx';
import { GRATICULE_PATH, MAP_H, MAP_W, NEIGHBORS, TUNISIA_PATH, project } from '../../data/tunisiaMap.js';

const LEGENDE = [
  { couleur: 'bg-primary shadow-[0_0_6px_#ffb0cd]', texte: 'Festivals & Électro' },
  { couleur: 'bg-tertiary shadow-[0_0_6px_#4cd7f6]', texte: 'Volontariat & Écologie' },
  { couleur: 'bg-secondary shadow-[0_0_6px_#d2bbff]', texte: 'Hackathons & Conférences' },
];

const ZOOM_MIN = 1;
const ZOOM_MAX = 1.8;

export default function TunisiaMap({ hotspots = [], region, selectedId, onSelect }) {
  const [zoom, setZoom] = useState(1);
  const radar = project([10.2, 36.8]);
  const lat = project([10.7, 37.45]);
  const sud = project([11.8, 32.55]);
  const sea = project([8.6, 37.85]);
  const algerie = project([6.6, 34.6]);
  const libye = project([11.9, 31.4]);
  const tunisie = project([9.2, 35.35]);

  return (
    <div className="relative flex-1 h-full min-h-[750px] flex items-center justify-center p-space-md select-none overflow-hidden">
      <div
        className="relative w-[340px] sm:w-[480px] md:w-[580px] lg:w-[680px] aspect-[1/1.3] flex items-center justify-center transition-transform duration-300"
        style={{ transform: `scale(${zoom})` }}
      >
        <svg
          className="w-full h-full drop-shadow-[0_0_25px_rgba(6,182,212,0.15)]"
          fill="none"
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="Carte de la Tunisie"
        >
          <defs>
            <linearGradient id="mapGlow" x1="0%" x2="100%" y1="0%" y2="100%">
              <stop offset="0%" stopColor="#0b6f86" stopOpacity="0.85" />
              <stop offset="55%" stopColor="#12384a" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#1d192c" stopOpacity="0.95" />
            </linearGradient>
            {/* fondu des bords : les voisins et le quadrillage s'effacent vers le cadre */}
            <radialGradient id="fadeGrad" cx="0.5" cy="0.5" r="0.72">
              <stop offset="0.55" stopColor="#fff" stopOpacity="1" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </radialGradient>
            <mask id="fadeMask" maskUnits="userSpaceOnUse" x="0" y="0" width={MAP_W} height={MAP_H}>
              <rect width={MAP_W} height={MAP_H} fill="url(#fadeGrad)" />
            </mask>
            <filter id="neonBlur" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur in="SourceGraphic" stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          <g mask="url(#fadeMask)">
            {/* Reperes lat / lon */}
            <path d={GRATICULE_PATH} stroke="#4cd7f6" strokeOpacity="0.12" strokeWidth="0.7" />

            {/* Pays voisins (contexte, volontairement discrets) */}
            {NEIGHBORS.map((n) => (
              <path key={n.id} d={n.d} fill="#1d192c" fillOpacity="0.7" stroke="#a68992" strokeOpacity="0.4" strokeWidth="1" strokeLinejoin="round" />
            ))}
          </g>

          {/* Contour reel de la Tunisie */}
          <path
            d={TUNISIA_PATH}
            fill="url(#mapGlow)"
            filter="url(#neonBlur)"
            stroke="#4cd7f6"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />

          {/* Grille radar sur le Grand Tunis */}
          <circle className="animate-spin" cx={radar.x} cy={radar.y} r="35" stroke="#4cd7f6" strokeDasharray="2 4" strokeOpacity="0.7" strokeWidth="1.5" style={{ animationDuration: '22s', transformOrigin: `${radar.x}px ${radar.y}px` }} />
          <circle className="animate-spin" cx={radar.x} cy={radar.y} r="70" stroke="#38bdf8" strokeDasharray="3 6" strokeOpacity="0.4" strokeWidth="1" style={{ animationDuration: '35s', transformOrigin: `${radar.x}px ${radar.y}px` }} />

          {/* Libelles */}
          <g fontFamily="Inter" letterSpacing="3" textAnchor="middle" fontWeight="700">
            <text x={sea.x} y={sea.y} fontSize="10" fill="#4cd7f6" fillOpacity="0.45">MER MÉDITERRANÉE</text>
            <text x={algerie.x} y={algerie.y} fontSize="11" fill="#debec8" fillOpacity="0.4">ALGÉRIE</text>
            <text x={libye.x} y={libye.y} fontSize="11" fill="#debec8" fillOpacity="0.4">LIBYE</text>
            <text x={tunisie.x} y={tunisie.y} fontSize="15" letterSpacing="5" fill="#acedff" fillOpacity="0.5">TUNISIE</text>
          </g>
          <text fill="#4cd7f6" fontFamily="Inter" fontSize="10" letterSpacing="1" x={lat.x} y={lat.y}>LAT 36°50'N LON 10°19'E</text>
          <text fill="#38bdf8" fontFamily="Inter" fontSize="9" letterSpacing="1" x={sud.x} y={sud.y}>ZONE SUD 33°53'N</text>
        </svg>

        {hotspots.map((h) => (
          <Hotspot
            key={h.id}
            h={h}
            selected={h.id === selectedId}
            dimmed={region !== 'all' && h.region !== region}
            onSelect={onSelect}
          />
        ))}
      </div>

      {/* Legende */}
      <div className="absolute bottom-space-md left-space-md hidden sm:flex flex-col gap-1 p-space-sm rounded-xl bg-surface-container-lowest/80 backdrop-blur-lg">
        {LEGENDE.map((l) => (
          <div key={l.texte} className="flex items-center gap-space-xs">
            <span className={`w-2 h-2 rounded-full ${l.couleur}`} />
            <span className="font-label-sm text-label-sm text-on-surface">{l.texte}</span>
          </div>
        ))}
      </div>

      {/* Zoom */}
      <div className="absolute bottom-space-md right-[380px] hidden xl:flex flex-col gap-1 bg-surface-container/80 backdrop-blur-md p-1 rounded-lg">
        <button aria-label="Zoom avant" onClick={() => setZoom((z) => Math.min(ZOOM_MAX, +(z + 0.2).toFixed(2)))} className="w-8 h-8 rounded bg-surface-container-high hover:bg-surface-container-highest text-on-surface flex items-center justify-center transition-colors">
          <span className="material-symbols-outlined text-sm">add</span>
        </button>
        <button aria-label="Zoom arrière" onClick={() => setZoom((z) => Math.max(ZOOM_MIN, +(z - 0.2).toFixed(2)))} className="w-8 h-8 rounded bg-surface-container-high hover:bg-surface-container-highest text-on-surface flex items-center justify-center transition-colors">
          <span className="material-symbols-outlined text-sm">remove</span>
        </button>
        <button aria-label="Recentrer" onClick={() => setZoom(1)} className="w-8 h-8 rounded bg-surface-container-high hover:bg-surface-container-highest text-tertiary flex items-center justify-center transition-colors">
          <span className="material-symbols-outlined text-sm">my_location</span>
        </button>
      </div>
    </div>
  );
}
