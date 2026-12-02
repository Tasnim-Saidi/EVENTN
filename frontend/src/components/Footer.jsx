import { Link } from 'react-router-dom';
import SafeImg from './SafeImg.jsx';
import { useApiStatus } from '../hooks/useApiStatus.js';

const LOGO =
  'https://lh3.googleusercontent.com/aida/ALJJyrBNiXEhYlWkHKn3WT8agJZ--H7hp96XDaezAgAbkfw1fajLU8rrOLXfOUQpmRz_MKgdAYjhq1jltkWoSoBfoxr3GMywNOPC0PlAtGyKdtQgrlyMvmNiaXUuaC1tcscBel7CWHh7ukGj0inBViWTfc9xDD9Xkf0yH1kpjHn4WB4SnZWN0sPJDiYAq6i6apEo21iTyXclKy9AaS1gguuo3d35Uob8kNYWz111EbmWrRF_3w';

const PLATEFORME = [['/decouvrir', 'Découvrir les événements'], ['/carte-interactive', 'Carte interactive'], ['/billetterie-qr', 'Billetterie QR'], ['/volontariat', 'Missions citoyennes'], ['/creer-un-evenement', 'Organiser un événement']];
const PARTENAIRES = ['ENICarthage', 'IEEE', 'JCI'];
const COMPTE = [['/connexion', 'Connexion / inscription'], ['/profil-utilisateur', 'Mon profil'], ['/mot-de-passe-oublie', 'Mot de passe oublié']];

export default function Footer() {
  const statut = useApiStatus();
  return (
    <footer className="w-full bg-surface-container-lowest/80 backdrop-blur-xl mt-space-xl rounded-t-[2.5rem] shadow-[0_-8px_30px_rgba(0,0,0,0.35)]">
      <div className="page py-space-xl">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-space-lg mb-space-xl">
          <div className="lg:col-span-2 space-y-space-md">
            <div className="flex items-center gap-space-sm">
              <SafeImg alt="EVENTN Logo" className="h-8 w-auto object-contain" src={LOGO} />
              <span className="font-headline-sm text-headline-sm font-bold text-on-surface tracking-tight">EVENTN</span>
            </div>
            <p className="font-body-sm text-body-sm text-on-surface-variant max-w-sm">Billetterie, événements et missions citoyennes en Tunisie.</p>
            {statut === 'hors-ligne' && (
              <div className="flex items-center gap-space-sm pt-space-xs">
                <span className="inline-flex items-center gap-space-xs px-space-sm py-1 rounded-full bg-error-container/30 font-label-sm text-label-sm text-error">
                  <span className="w-2 h-2 rounded-full bg-error" />Service momentanément indisponible
                </span>
              </div>
            )}
          </div>

          <div>
            <h4 className="font-title-md text-title-md text-on-surface mb-space-sm">Plateforme</h4>
            <ul className="space-y-space-xs font-body-sm text-body-sm">
              {PLATEFORME.map(([to, t]) => (
                <li key={to}><Link to={to} className="text-on-surface-variant hover:text-primary transition-colors">{t}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-title-md text-title-md text-on-surface mb-space-sm">Partenaires</h4>
            <ul className="space-y-space-xs font-body-sm text-body-sm">
              {PARTENAIRES.map((t) => (
                <li key={t} className="text-on-surface-variant">{t}</li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="font-title-md text-title-md text-on-surface mb-space-sm">Mon compte</h4>
            <ul className="space-y-space-xs font-body-sm text-body-sm">
              {COMPTE.map(([to, t]) => (
                <li key={to}><Link to={to} className="text-on-surface-variant hover:text-primary transition-colors">{t}</Link></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="pt-space-lg flex flex-col md:flex-row items-center justify-between gap-space-md text-on-surface-variant font-label-sm text-label-sm">
          <p>© 2026 EVENTN Tunisie</p>
        </div>
      </div>
    </footer>
  );
}
