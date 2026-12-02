import { project } from '../../data/tunisiaMap.js';

// Classes ecrites en entier pour que Tailwind les detecte
const TONES = {
  tertiary: {
    ring: 'bg-tertiary/30', ringStrong: 'bg-tertiary/40', halo: 'bg-tertiary-container/60',
    marker: 'bg-tertiary shadow-[0_0_10px_#4cd7f6]', markerActive: 'bg-tertiary shadow-[0_0_16px_#4cd7f6]',
    dot: 'bg-on-tertiary-container', dotActive: 'bg-on-tertiary', sub: 'text-tertiary', border: 'border-tertiary/30',
    glow: 'bg-tertiary shadow-[0_0_6px_#4cd7f6]', arrow: 'text-tertiary',
  },
  secondary: {
    ring: 'bg-secondary/30', ringStrong: 'bg-secondary/40', halo: 'bg-secondary-container/60',
    marker: 'bg-secondary-container shadow-[0_0_12px_#d2bbff]', markerActive: 'bg-secondary-container shadow-[0_0_16px_#d2bbff]',
    dot: 'bg-secondary', dotActive: 'bg-secondary', sub: 'text-secondary', border: 'border-secondary/30',
    glow: 'bg-secondary shadow-[0_0_6px_#d2bbff]', arrow: 'text-secondary',
  },
  primary: {
    ring: 'bg-primary/30', ringStrong: 'bg-primary/40', halo: 'bg-primary-container/60',
    marker: 'bg-primary-container shadow-[0_0_12px_#ffb0cd]', markerActive: 'bg-primary-container shadow-[0_0_16px_#ffb0cd]',
    dot: 'bg-on-primary', dotActive: 'bg-on-primary', sub: 'text-primary', border: 'border-primary/30',
    glow: 'bg-primary shadow-[0_0_6px_#ffb0cd]', arrow: 'text-primary',
  },
};

export default function Hotspot({ h, selected, dimmed, onSelect }) {
  const t = TONES[h.tone];
  const { left, top } = project(h.coord);
  const { dx, dy } = h.label;

  const point = selected ? (
    <>
      <span className={`absolute -inset-3 rounded-full ${t.ringStrong} animate-ping`} />
      <span className={`absolute -inset-1.5 rounded-full ${t.halo} blur-sm`} />
      <div className={`relative w-5 h-5 rounded-full ${t.markerActive} border-2 border-surface flex items-center justify-center`}>
        <span className={`w-1.5 h-1.5 rounded-full ${t.dotActive}`} />
      </div>
    </>
  ) : (
    <>
      <span className={`absolute -inset-2 rounded-full ${t.ring} animate-pulse`} />
      <div className={`relative ${h.compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} rounded-full ${t.marker} flex items-center justify-center`}>
        {h.sun ? (
          <span className="material-symbols-outlined text-[10px] text-on-primary">wb_sunny</span>
        ) : (
          !h.compact && <span className={`w-1.5 h-1.5 rounded-full ${t.dot}`} />
        )}
      </div>
    </>
  );

  const etiquette = selected ? (
    <div className={`pl-space-xs pr-space-sm py-1 rounded-lg bg-surface-container-high/90 backdrop-blur-md shadow-xl flex items-center gap-space-xs group-hover:scale-105 transition-all border ${t.border}`}>
      <span className={`w-2 h-2 rounded-full ${t.glow}`} />
      <div className="flex flex-col">
        <span className="font-label-sm text-label-sm font-bold text-on-surface uppercase tracking-wider whitespace-nowrap">{h.nom}</span>
        <span className={`font-label-sm text-[9px] ${t.sub} font-semibold whitespace-nowrap`}>{h.detail}</span>
      </div>
      <span className={`material-symbols-outlined text-xs ${t.arrow}`}>arrow_forward_ios</span>
    </div>
  ) : h.compact ? (
    <div className="px-space-xs py-0.5 rounded bg-surface-container/90 backdrop-blur-md hidden sm:flex items-center gap-1 group-hover:scale-105 transition-all whitespace-nowrap">
      <span className={`font-label-sm text-[9px] ${t.sub} font-bold`}>{h.nom}</span>
    </div>
  ) : (
    <div className="px-space-sm py-1 rounded-lg bg-surface-container-high/90 backdrop-blur-md shadow-md flex items-center gap-1.5 group-hover:scale-105 transition-all">
      <div className="flex flex-col">
        <span className="font-label-sm text-label-sm font-bold text-on-surface whitespace-nowrap">{h.nom}</span>
        <span className={`font-label-sm text-[9px] ${t.sub} font-semibold whitespace-nowrap`}>{h.detail}</span>
      </div>
    </div>
  );

  // rayon du point (px) : sert a poser le CENTRE du point exactement sur la coordonnee
  const rayon = selected ? 10 : h.compact ? 7 : 8;

  return (
    <div className="absolute w-0 h-0" style={{ left: `${left}%`, top: `${top}%` }}>
      <div
        role="button"
        tabIndex={dimmed ? -1 : 0}
        aria-label={`${h.nom} : ${h.detail}`}
        aria-pressed={selected}
        onClick={() => onSelect(h.id)}
        onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && onSelect(h.id)}
        className={`absolute top-0 -translate-y-1/2 flex items-center cursor-pointer group transition-opacity duration-300 focus:outline-none ${
          selected ? 'z-20' : 'z-10'
        } ${dimmed ? 'opacity-25 pointer-events-none' : ''}`}
        style={{ left: -rayon }}
      >
        <div className="relative flex items-center justify-center shrink-0">{point}</div>
        <div className="ml-space-sm" style={{ transform: `translate(${dx}px, ${dy}px)` }}>
          {etiquette}
        </div>
      </div>
    </div>
  );
}
