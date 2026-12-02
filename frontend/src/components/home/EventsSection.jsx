import EventCard from './EventCard';
import { Link } from 'react-router-dom';
import { CartesSquelette, Erreur, Vide } from '../common/Etat.jsx';
import { PUCES } from '../../services/accueil.js';

const PUCE_ACTIVE = 'px-space-md py-1.5 rounded-full bg-tertiary text-on-tertiary font-label-md text-label-md font-bold shadow-[0_0_12px_rgba(76,215,246,0.5)] whitespace-nowrap';
const PUCE = 'px-space-md py-1.5 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface-variant font-label-md text-label-md transition-colors whitespace-nowrap';

export default function EventsSection({ cartes, puce, onPuce, onReserve, chargement, erreur, onRetry, tri, onTri, onReset, filtresActifs }) {
  return (
    <section id="evenements" className="page py-space-xl scroll-mt-24">
      <div className="w-full flex flex-col gap-space-lg">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
          <div>
            <span className="font-label-sm text-label-sm uppercase tracking-widest text-secondary font-bold">Prochainement</span>
            <h3 className="font-headline-lg text-headline-lg text-on-surface">À ne pas manquer</h3>
          </div>
          <div className="flex items-center gap-space-xs overflow-x-auto pb-2 scrollbar-none">
            {PUCES.map((p) => (
              <button key={p.id} onClick={() => onPuce(p.id)} aria-pressed={puce === p.id} className={puce === p.id ? PUCE_ACTIVE : PUCE}>{p.label}</button>
            ))}
          </div>
        </div>

        {!chargement && !erreur && (
          <div className="flex flex-wrap items-center justify-between gap-space-sm -mt-space-xs" aria-live="polite">
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              <strong className="text-on-surface">{cartes.length}</strong> événement{cartes.length > 1 ? 's' : ''}
              {filtresActifs && (
                <button onClick={onReset} className="ml-space-sm text-tertiary hover:underline cursor-pointer">Réinitialiser les filtres</button>
              )}
            </p>
            <label className="flex items-center gap-space-xs font-label-md text-label-md text-on-surface-variant">
              Trier par
              <select value={tri} onChange={(e) => onTri(e.target.value)} className="bg-surface-container-high text-on-surface rounded-lg px-space-sm py-1.5 border-0 focus:ring-1 focus:ring-tertiary cursor-pointer" aria-label="Trier les événements">
                <option value="date">Date (plus proches)</option>
                <option value="prix-asc">Prix croissant</option>
                <option value="prix-desc">Prix décroissant</option>
              </select>
            </label>
          </div>
        )}

        {chargement ? (
          <CartesSquelette />
        ) : erreur ? (
          <Erreur message={erreur} onRetry={onRetry} />
        ) : cartes.length === 0 ? (
          <Vide icone="search_off" titre="Aucun événement ne correspond" texte="Essayez un autre mot-clé, élargissez le budget ou réinitialisez les filtres.">
            {filtresActifs && <button onClick={onReset} className="px-space-md py-2 rounded-lg bg-surface-container-high text-on-surface font-label-md font-bold hover:bg-surface-container-highest">Réinitialiser les filtres</button>}
            <Link to="/creer-un-evenement" className="px-space-md py-2 rounded-lg bg-tertiary-container text-on-tertiary font-label-md font-bold">Créer un événement</Link>
          </Vide>
        ) : (
          <div className="grid gap-space-md grid-cols-[repeat(auto-fill,minmax(min(100%,21rem),1fr))]">
            {cartes.map((event) => <EventCard key={event.id} event={event} onReserve={onReserve} />)}
          </div>
        )}
      </div>
    </section>
  );
}
