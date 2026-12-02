import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { initiales, useAuth } from '../context/AuthContext.jsx';
import { ACTION_PRINCIPALE, LIBELLES_ROLE, MENU_COMPTE, MENU_PRINCIPAL, roleDe } from '../config/roles.js';

const ICONES_NAV = {
  '/decouvrir': 'explore',
  '/carte-interactive': 'map',
  '/volontariat': 'volunteer_activism',
  '/billetterie-qr': 'confirmation_number',
  '/espace-organisateur': 'dashboard',
  '/admin': 'admin_panel_settings',
};

// Menu des petits ecrans (< 1280 px) : meme contenu que le header, selon le role (config/roles.js)
export default function MenuMobile() {
  const { utilisateur, connecte, deconnexion } = useAuth();
  const role = roleDe(utilisateur);
  const [ouvert, setOuvert] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();

  useEffect(() => { setOuvert(false); }, [pathname]); // referme a chaque navigation
  useEffect(() => {
    if (!ouvert) return undefined;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && setOuvert(false);
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [ouvert]);

  function chercher(e) {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get('q')?.toString().trim();
    navigate(q ? `/decouvrir?q=${encodeURIComponent(q)}` : '/decouvrir');
    setOuvert(false);
  }

  const action = ACTION_PRINCIPALE[role];
  const lien = ({ isActive }) => `flex items-center gap-space-sm px-space-md py-3 rounded-2xl font-label-lg text-label-lg transition-colors ${isActive ? 'bg-gradient-to-r from-tertiary-container to-primary-container text-white' : 'text-on-surface hover:bg-surface-container-high'}`;

  return (
    <>
      <button onClick={() => setOuvert(true)} aria-label="Ouvrir le menu" aria-expanded={ouvert} className="xl:hidden p-space-xs rounded-full text-on-surface hover:bg-surface-container-high transition-colors">
        <span className="material-symbols-outlined">menu</span>
      </button>

      {ouvert && createPortal(
        <div className="xl:hidden fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm" onClick={() => setOuvert(false)}>
          <nav
            aria-label="Menu principal"
            onClick={(e) => e.stopPropagation()}
            className="absolute right-0 top-0 h-full w-[86%] max-w-sm bg-surface-container-low shadow-[-12px_0_40px_rgba(0,0,0,0.6)] rounded-l-[2rem] p-space-md flex flex-col gap-space-md overflow-y-auto animate-fade-up"
          >
            <div className="flex items-center justify-between">
              {connecte ? (
                <div className="flex items-center gap-space-sm min-w-0">
                  <span className="w-10 h-10 shrink-0 rounded-full bg-tertiary-container text-on-tertiary font-bold flex items-center justify-center">{initiales(utilisateur.nom)}</span>
                  <div className="min-w-0">
                    <div className="font-title-md text-title-md font-bold text-on-surface truncate">{utilisateur.nom}</div>
                    <div className="font-label-sm text-label-sm text-tertiary font-semibold">{LIBELLES_ROLE[role]}</div>
                  </div>
                </div>
              ) : (
                <span className="font-headline-sm text-title-md font-bold text-on-surface">Menu</span>
              )}
              <button onClick={() => setOuvert(false)} aria-label="Fermer le menu" className="p-space-xs rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-high">
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={chercher} className="flex items-center bg-surface-container px-space-md py-2 rounded-full focus-within:ring-1 focus-within:ring-tertiary">
              <span className="material-symbols-outlined text-outline text-lg mr-space-sm">search</span>
              <input name="q" type="search" placeholder="Rechercher un événement…" aria-label="Rechercher" className="bg-transparent text-on-surface placeholder:text-outline font-body-sm text-body-sm focus:outline-none w-full" />
            </form>

            <div className="flex flex-col gap-1">
              {MENU_PRINCIPAL[role].map(([to, label]) => (
                <NavLink key={to} to={to} className={lien}>
                  <span className="material-symbols-outlined">{ICONES_NAV[to] ?? 'chevron_right'}</span>{label}
                </NavLink>
              ))}
            </div>

            <Link to={action.to} className="flex items-center justify-center gap-space-xs px-space-md py-3 rounded-full font-label-lg text-label-lg text-on-tertiary-container font-bold bg-gradient-to-r from-tertiary-container to-tertiary shadow-[0_0_16px_#4cd7f6]">
              <span className="material-symbols-outlined text-base">{action.icone}</span>{action.label}
            </Link>

            {connecte ? (
              <div className="flex flex-col gap-1 pt-space-sm border-t border-outline-variant/30">
                {(MENU_COMPTE[role] ?? []).map((m) => (
                  <NavLink key={m.to} to={m.to} end className={lien}>
                    <span className="material-symbols-outlined text-tertiary">{m.icone}</span>{m.label}
                  </NavLink>
                ))}
                <button onClick={() => deconnexion().then(() => navigate('/decouvrir'))} className="flex items-center gap-space-sm px-space-md py-3 rounded-2xl font-label-lg text-label-lg text-error hover:bg-surface-container-high text-left">
                  <span className="material-symbols-outlined">logout</span>Déconnexion
                </button>
              </div>
            ) : (
              <Link to="/connexion" className="flex items-center justify-center gap-1 px-space-md py-3 rounded-full font-label-lg text-label-lg text-on-surface bg-surface-container-high hover:bg-surface-container-highest">
                <span className="material-symbols-outlined text-base text-tertiary">login</span>Connexion / Inscription
              </Link>
            )}
          </nav>
        </div>,
        document.body,
      )}
    </>
  );
}
