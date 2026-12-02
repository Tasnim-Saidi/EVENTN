import { Link } from 'react-router-dom';
import { prixTexte } from '../../services/evenements.js';
import { useToast } from '../../context/ToastContext.jsx';

// Evenement phare = prochain evenement a venir (donnees reelles de l'API)
export default function EvenementPhare({ evenement: e }) {
  const toast = useToast();
  if (!e) {
    return (
      <div className="bg-surface-container-low rounded-xl p-space-lg shadow-lg flex flex-col items-center justify-center text-center gap-space-sm">
        <span className="material-symbols-outlined text-3xl text-tertiary">event_available</span>
        <p className="font-body-md text-on-surface-variant">Aucun événement publié pour le moment.</p>
        <Link to="/creer-un-evenement" className="px-space-md py-2 rounded-lg bg-tertiary-container text-on-tertiary font-label-md font-bold">Créer un événement</Link>
      </div>
    );
  }
  const jours = Math.ceil((e.debut.getTime() - Date.now()) / 86400000);
  return (
    <div className="bg-surface-container-low rounded-xl p-space-lg shadow-lg flex flex-col justify-between relative overflow-hidden">
      <div className="space-y-space-md">
        <div className="flex items-center justify-between">
          <span className="font-label-sm text-label-sm px-2 py-0.5 rounded-full bg-tertiary-container text-on-tertiary font-bold uppercase tracking-wider shadow-[0_0_8px_rgba(14,165,233,0.4)]">Événement Phare Actif</span>
          <span className="text-tertiary font-label-sm text-label-sm flex items-center gap-1 font-bold">
            <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse" />{jours > 0 ? `J-${jours}` : 'En cours'}
          </span>
        </div>
        <div className="space-y-2">
          <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">{e.titre}</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-3">{e.description || 'Aucune description.'}</p>
        </div>
        <div className="p-space-sm rounded-xl bg-surface-container flex items-center gap-space-sm">
          <span className="material-symbols-outlined text-2xl text-secondary">domain</span>
          <div className="flex flex-col min-w-0">
            <span className="font-title-md text-title-md font-bold text-on-surface truncate">{e.lieu.nom}</span>
            <span className="font-body-sm text-body-sm text-on-surface-variant">{[e.lieu.adresse, e.lieu.ville, 'Tunisie'].filter(Boolean).join(', ')}</span>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-space-sm pt-space-xs">
          <div className="bg-surface-container p-space-sm rounded-lg">
            <span className="font-label-sm text-label-sm text-on-surface-variant block">Jauge Totale</span>
            <span className="font-headline-sm text-title-md font-bold text-on-surface">{e.jauge} Places</span>
          </div>
          <div className="bg-surface-container p-space-sm rounded-lg">
            <span className="font-label-sm text-label-sm text-on-surface-variant block">Tarif</span>
            <span className="font-headline-sm text-title-md font-bold text-tertiary">{prixTexte(e)}</span>
          </div>
        </div>
      </div>
      <div className="pt-space-md flex items-center gap-space-xs">
        <Link to={`/evenements/${e.id}`} className="flex-1 py-2 rounded-xl bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md text-label-md font-bold transition-all text-center">Consulter le Programme</Link>
        <button
          aria-label="Partager"
          onClick={() => { navigator.clipboard?.writeText(`${location.origin}/evenements/${e.id}`); toast('Lien copié dans le presse-papiers'); }}
          className="p-2 rounded-xl bg-surface-container hover:bg-primary/20 text-on-surface hover:text-primary transition-colors"
        >
          <span className="material-symbols-outlined text-lg">share</span>
        </button>
      </div>
    </div>
  );
}
