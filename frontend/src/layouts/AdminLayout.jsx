import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import SafeImg from '../components/SafeImg.jsx';
import { initiales, useAuth } from '../context/AuthContext.jsx';
import { useApiStatus } from '../hooks/useApiStatus.js';
import Header from '../components/Header.jsx';
import AnimatedBackground from '../components/common/AnimatedBackground.jsx';
import RequireOrganisateur from '../components/common/RequireOrganisateur.jsx';
import TitrePage from '../components/common/TitrePage.jsx';

const LOGO =
  'https://lh3.googleusercontent.com/aida/ALJJyrBNiXEhYlWkHKn3WT8agJZ--H7hp96XDaezAgAbkfw1fajLU8rrOLXfOUQpmRz_MKgdAYjhq1jltkWoSoBfoxr3GMywNOPC0PlAtGyKdtQgrlyMvmNiaXUuaC1tcscBel7CWHh7ukGj0inBViWTfc9xDD9Xkf0yH1kpjHn4WB4SnZWN0sPJDiYAq6i6apEo21iTyXclKy9AaS1gguuo3d35Uob8kNYWz111EbmWrRF_3w';

const NAV = [
  { to: '/espace-organisateur', icone: 'dashboard', label: 'Tableau de bord', fin: true },
  { to: '/espace-organisateur/controle-acces', icone: 'qr_code_scanner', label: "Contrôle d'accès" },
  { to: '/espace-organisateur/benevoles', icone: 'group', label: 'Bénévoles' },
  { to: '/decouvrir', icone: 'public', label: 'Retour au site' },
];
const ACTIF = 'flex items-center gap-space-sm px-space-md py-space-sm transition-all bg-tertiary-container text-on-tertiary font-label-lg rounded-full shadow-[0_0_15px_rgba(14,165,233,0.3)]';
const INACTIF = 'flex items-center gap-space-sm px-space-md py-space-sm rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-all';

export default function AdminLayout() {
  const { estAdmin } = useAuth();
  const statut = useApiStatus();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <div className="relative min-h-screen">
      <TitrePage />
      <AnimatedBackground />
      <Header />
      <aside className="fixed left-0 top-20 h-[calc(100%-5rem)] w-64 bg-surface-container-lowest/70 backdrop-blur-xl z-40 flex-col p-space-md rounded-tr-[2rem] shadow-[2px_0_24px_rgba(0,0,0,0.35)] hidden lg:flex">
        

        <div className="mb-space-md px-space-xs">
          <div className="p-space-sm rounded-xl bg-surface-container-low flex items-center justify-between">
            <div className="flex items-center gap-space-xs">
              <span className={`w-2 h-2 rounded-full ${statut === 'en-ligne' ? 'bg-tertiary' : statut === 'hors-ligne' ? 'bg-error' : 'bg-outline'}`} />
              <span className="font-label-sm text-label-sm text-on-surface-variant">Connexion au service</span>
            </div>
            <span className={`font-label-sm text-label-sm font-bold ${statut === 'hors-ligne' ? 'text-error' : 'text-tertiary'}`}>
              {statut === 'en-ligne' ? 'OK' : statut === 'hors-ligne' ? 'Coupée' : '…'}
            </span>
          </div>
        </div>

        <nav className="flex-1 space-y-space-xs">
          {[...NAV.slice(0, 3), ...(estAdmin ? [{ to: '/admin', icone: 'admin_panel_settings', label: 'Administration' }] : []), NAV[3]].map((n) => (
            <NavLink key={n.to} to={n.to} end={n.fin} className={({ isActive }) => (isActive ? ACTIF : INACTIF)}>
              <span className="material-symbols-outlined text-lg">{n.icone}</span>
              <span className="font-label-lg text-label-lg font-bold">{n.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="pt-space-md">
          <Link to="/creer-un-evenement" className="w-full flex items-center justify-center gap-space-xs py-space-sm rounded-full font-label-lg text-label-lg text-on-tertiary bg-gradient-to-r from-tertiary-container to-tertiary font-bold shadow-[0_0_16px_rgba(14,165,233,0.4)] hover:brightness-110 transition-all">
            <span className="material-symbols-outlined text-base">add</span>Nouvel événement
          </Link>
        </div>
      </aside>

      <div className="relative z-10 lg:pl-64">
        
        <main className="relative z-10 w-full pt-20 min-h-screen">
          <RequireOrganisateur><Outlet /></RequireOrganisateur>
        </main>
      </div>
    </div>
  );
}
