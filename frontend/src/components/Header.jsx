import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import SafeImg from './SafeImg.jsx';
import MenuMobile from './MenuMobile.jsx';
import Notifications from './Notifications.jsx';
import { initiales, useAuth } from '../context/AuthContext.jsx';
import { ACTION_PRINCIPALE, LIBELLES_ROLE, MENU_COMPTE, MENU_PRINCIPAL, roleDe } from '../config/roles.js';

const LOGO =
  'https://lh3.googleusercontent.com/aida/ALJJyrBNiXEhYlWkHKn3WT8agJZ--H7hp96XDaezAgAbkfw1fajLU8rrOLXfOUQpmRz_MKgdAYjhq1jltkWoSoBfoxr3GMywNOPC0PlAtGyKdtQgrlyMvmNiaXUuaC1tcscBel7CWHh7ukGj0inBViWTfc9xDD9Xkf0yH1kpjHn4WB4SnZWN0sPJDiYAq6i6apEo21iTyXclKy9AaS1gguuo3d35Uob8kNYWz111EbmWrRF_3w';

// Menu commun a toutes les pages : la pastille glisse vers l'onglet survole, puis revient sur l'onglet actif
// Les entrees dependent du role (voir config/roles.js)
function MenuPrincipal() {
  const { utilisateur } = useAuth();
  const NAV = MENU_PRINCIPAL[roleDe(utilisateur)];
  const { pathname, state } = useLocation();
  const refs = useRef([]);
  const [pos, setPos] = useState(null);
  const [survol, setSurvol] = useState(null);

  // Une page protegee (Billetterie, Espace Organisateur) redirige vers /connexion : on garde l'onglet demande
  const chemin = pathname === '/connexion' && state?.from ? state.from : pathname;
  const actif = NAV.findIndex(([to]) => chemin === to || chemin.startsWith(`${to}/`) || chemin.startsWith(`${to}?`));
  const cible = survol ?? actif;

  useEffect(() => {
    const place = () => {
      const el = refs.current[cible];
      setPos(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [cible, NAV]);

  return (
    <nav className="hidden xl:flex relative items-center gap-1 p-1 rounded-full bg-surface-container/60" onMouseLeave={() => setSurvol(null)}>
      <span
        aria-hidden="true"
        className="absolute top-1 bottom-1 rounded-full bg-gradient-to-r from-tertiary-container to-primary-container shadow-[0_2px_16px_rgba(247,81,161,0.4)] transition-all duration-500 ease-[cubic-bezier(.3,1.3,.5,1)]"
        style={pos ? { left: pos.left, width: pos.width, opacity: 1 } : { opacity: 0 }}
      />
      {NAV.map(([to, label], i) => (
        <NavLink
          key={to}
          to={to}
          ref={(el) => { refs.current[i] = el; }}
          onMouseEnter={() => setSurvol(i)}
          onFocus={() => setSurvol(i)}
          onBlur={() => setSurvol(null)}
          className={`relative z-10 px-4 py-2 rounded-full whitespace-nowrap font-label-lg text-label-md transition-colors duration-300 ${i === cible ? 'text-white' : 'text-on-surface-variant'}`}
        >
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export default function Header() {
  const { utilisateur, connecte, deconnexion } = useAuth();
  const roleCourant = roleDe(utilisateur);
  const action = ACTION_PRINCIPALE[roleCourant];
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const recherche = useRef(null);

  function chercher(e) {
    if (e.key === 'Enter') {
      const q = e.currentTarget.value.trim();
      navigate(q ? `/decouvrir?q=${encodeURIComponent(q)}` : '/decouvrir');
    }
  }

  // Raccourci clavier Ctrl/Cmd + K pour la recherche
  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        recherche.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="fixed top-0 left-0 w-full z-50 bg-surface-container-lowest/70 backdrop-blur-2xl rounded-b-[2rem] shadow-[0_8px_30px_rgba(0,0,0,0.35)]">
      <div className="page h-20 flex items-center justify-between gap-space-md">
        <div className="flex items-center gap-space-md min-w-0">
          <Link className="flex items-center gap-space-sm group" to="/decouvrir">
            <SafeImg alt="EVENTN Logo" className="h-8 w-auto object-contain" src={LOGO} />
            <div className="flex flex-col">
              <span className="font-headline-sm text-title-md font-bold tracking-tight text-on-surface group-hover:text-primary transition-colors">EVENTN</span>
              <span className="font-label-sm text-label-sm text-tertiary">Tunisie</span>
            </div>
          </Link>
          <div className="h-6 w-px bg-surface-container-highest hidden xl:block" />
          <MenuPrincipal />
        </div>

        <div className="hidden md:flex items-center flex-1 min-w-[150px] max-w-md mx-space-sm">
          <div className="w-full flex items-center bg-surface-container px-space-md py-space-xs rounded-full shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)] focus-within:ring-1 focus-within:ring-tertiary transition-all">
            <span className="material-symbols-outlined text-outline text-lg mr-space-sm">search</span>
            <input
              ref={recherche}
              onKeyDown={chercher}
              className="bg-transparent text-on-surface placeholder:text-outline text-body-sm font-body-sm focus:outline-none w-full"
              placeholder="Rechercher un événement, une ville…"
              title="Raccourci : Ctrl+K"
              type="text"
            />
          </div>
        </div>

        <div className="flex items-center gap-space-sm">
          <Link
            className="hidden lg:inline-flex whitespace-nowrap items-center gap-space-xs px-space-md py-space-xs rounded-full font-label-lg text-label-lg text-on-tertiary-container font-bold bg-gradient-to-r from-tertiary-container to-tertiary shadow-[0_0_16px_#4cd7f6] hover:brightness-110 active:scale-95 transition-all"
            to={action.to}
          >
            <span className="material-symbols-outlined text-base">{action.icone}</span>{action.label}
          </Link>

          <Notifications />

          {connecte ? (
            <div className="relative flex items-center gap-space-sm pl-space-xs">
              <div className="hidden 2xl:flex flex-col items-end whitespace-nowrap">
                <span className="font-label-sm text-label-sm font-bold text-on-surface">{utilisateur.nom}</span>
                <span className="font-label-sm text-label-sm text-tertiary font-semibold">{LIBELLES_ROLE[roleCourant]}</span>
              </div>
              <button onClick={() => setMenu((m) => !m)} aria-label="Menu du compte" className="relative rounded-full focus:outline-none">
                <span className="w-9 h-9 rounded-full bg-tertiary-container text-on-tertiary font-bold flex items-center justify-center text-sm hover:ring-2 hover:ring-primary transition-all">
                  {initiales(utilisateur.nom)}
                </span>
                <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-tertiary rounded-full ring-2 ring-surface" />
              </button>
              {menu && (
                <div className="absolute right-0 top-12 w-52 rounded-xl bg-surface-container-high shadow-2xl p-space-xs flex flex-col" onMouseLeave={() => setMenu(false)}>
                  {(MENU_COMPTE[roleCourant] ?? []).map((m) => (
                    <Link key={m.to} onClick={() => setMenu(false)} to={m.to} className="px-space-sm py-space-xs rounded-lg font-label-md text-on-surface hover:bg-surface-container-highest flex items-center gap-2">
                      <span className="material-symbols-outlined text-base text-tertiary">{m.icone}</span>{m.label}
                    </Link>
                  ))}
                  <button onClick={() => { setMenu(false); deconnexion().then(() => navigate('/decouvrir')); }} className="px-space-sm py-space-xs rounded-lg font-label-md text-error hover:bg-surface-container-highest flex items-center gap-2 text-left">
                    <span className="material-symbols-outlined text-base">logout</span>Déconnexion
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/connexion" className="hidden sm:flex px-space-md py-space-xs rounded-full font-label-lg text-label-lg text-on-surface bg-surface-container-high hover:bg-surface-container-highest transition-colors flex items-center gap-1">
              <span className="material-symbols-outlined text-base text-tertiary">login</span>Connexion
            </Link>
          )}
          <MenuMobile />
        </div>
      </div>
    </header>
  );
}
