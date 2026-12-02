import { Link } from 'react-router-dom';

export default function HeroHeadline({ onExplore }) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-space-md">
      <div className="flex flex-col gap-space-xs max-w-3xl">
                <h1 className="font-headline-xl font-extrabold text-[1.9rem] sm:text-4xl xl:text-[2.75rem] text-on-surface tracking-tight leading-[1.1]">
          Vibrez au rythme de la{' '}
          <span className="text-transparent bg-clip-text bg-animated-text animate-gradient bg-gradient-to-r from-tertiary via-primary-container to-secondary">Tunisie</span>
        </h1>
        <p className="font-body-md text-body-md text-on-surface-variant max-w-2xl">
          Réservez vos billets et rejoignez des missions citoyennes partout en Tunisie.
        </p>
      </div>
      <div className="flex flex-wrap gap-space-sm shrink-0">
        <button onClick={onExplore} className="px-space-md py-3 rounded-full bg-tertiary text-on-tertiary hover:-translate-y-0.5 hover:scale-105 font-label-md text-label-md font-bold shadow-[0_0_16px_rgba(76,215,246,0.4)] hover:brightness-110 transition-all cursor-pointer flex items-center gap-1">
          Explorer les événements
        </button>
        <Link to="/creer-un-evenement" className="px-space-md py-3 rounded-full bg-surface-container-high/80 backdrop-blur hover:-translate-y-0.5 text-on-surface font-label-md text-label-md font-bold hover:bg-surface-container-highest transition flex items-center gap-1">
          Publier un événement
        </Link>
      </div>
    </div>
  );
}
