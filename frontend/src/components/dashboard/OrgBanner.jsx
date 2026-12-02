import { Link } from 'react-router-dom';
import { initiales, useAuth } from '../../context/AuthContext.jsx';

// En-tete compact du tableau de bord : qui je suis + les 3 actions les plus frequentes
const BOUTON = 'flex items-center justify-center gap-1.5 px-space-md py-2.5 rounded-xl font-label-lg text-label-lg font-bold transition-all active:scale-95 whitespace-nowrap';

export default function OrgBanner({ onCreer, onMission }) {
  const { utilisateur: u } = useAuth();
  const heure = new Date().getHours();
  const salut = heure < 5 || heure >= 18 ? 'Bonsoir' : 'Bonjour';
  return (
    <section className="w-full bg-surface-container-low/90 backdrop-blur-xl rounded-2xl p-space-lg shadow-xl relative overflow-hidden">
      <div className="absolute -right-20 -top-24 w-72 h-72 rounded-full bg-tertiary-container/30 blur-3xl pointer-events-none" />
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-space-md">
        <div className="flex items-center gap-space-md min-w-0">
          <span className="w-14 h-14 shrink-0 rounded-2xl bg-gradient-to-br from-tertiary-container to-secondary text-white font-headline-sm text-title-md font-bold flex items-center justify-center shadow-lg">
            {initiales(u.organisation || u.nom)}
          </span>
          <div className="min-w-0">
            <p className="font-label-md text-label-md text-on-surface-variant">{salut} 👋</p>
            <div className="flex flex-wrap items-center gap-space-xs">
              <h1 className="font-headline-sm text-headline-sm font-bold text-on-surface leading-tight">{u.organisation || u.nom}</h1>
              {u.organisateurVerifie && (
                <span className="flex items-center gap-1 px-space-xs py-0.5 rounded-full bg-tertiary-container/30 text-tertiary font-label-sm text-label-sm font-bold">
                  <span className="material-symbols-outlined text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>verified</span>Vérifié
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm lg:flex">
          <button onClick={onCreer} className={`${BOUTON} bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary shadow-[0_0_20px_rgba(14,165,233,0.4)] hover:brightness-110`}>
            <span className="material-symbols-outlined text-lg">add_circle</span>Créer un événement
          </button>
          <Link to="/espace-organisateur/controle-acces" className={`${BOUTON} bg-surface-container-high text-on-surface hover:bg-surface-container-highest`}>
            <span className="material-symbols-outlined text-lg text-tertiary">qr_code_scanner</span>Scanner des billets
          </Link>
          <button onClick={onMission} className={`${BOUTON} bg-surface-container-high text-on-surface hover:bg-surface-container-highest`}>
            <span className="material-symbols-outlined text-lg text-secondary">volunteer_activism</span>Publier une mission
          </button>
        </div>
      </div>
    </section>
  );
}
