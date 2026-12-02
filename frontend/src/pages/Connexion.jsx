import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { ACCUEIL_ROLE } from '../config/roles.js';

const CHAMP = 'w-full bg-surface-container-lowest/80 pl-11 pr-space-md py-3 rounded-full text-[0.95rem] text-on-surface placeholder:text-outline font-body-md focus:outline-none focus:ring-2 focus:ring-tertiary transition-shadow';

export default function Connexion() {
  const { connecte, role, connexion, inscription } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { state } = useLocation();
  // Page demandee avant la connexion, sinon l'accueil du role (admin -> /admin, organisateur -> son espace)
  const dest = state?.from ?? ACCUEIL_ROLE[role] ?? '/decouvrir';
  const [mode, setMode] = useState('connexion');
  const [f, setF] = useState({ nom: '', email: '', motDePasse: '' });
  const [erreur, setErreur] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [voir, setVoir] = useState(false);

  if (connecte) return <Navigate to={dest} replace />;
  const maj = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function soumettre(e) {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      const u = mode === 'connexion' ? await connexion(f.email, f.motDePasse) : await inscription(f.nom, f.email, f.motDePasse);
      toast(mode === 'connexion' ? `Bienvenue ${u.nom}` : 'Compte créé, bienvenue !');
      navigate(state?.from ?? ACCUEIL_ROLE[u.role] ?? '/decouvrir', { replace: true });
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  const AVANTAGES = [
    ['confirmation_number', 'Billets QR sécurisés', 'Présentez votre QR à l\'entrée.'],
    ['volunteer_activism', 'Missions citoyennes', 'Événements solidaires et écologiques.'],
    ['event_available', 'Tout au même endroit', 'Concerts, tech, sport, 24 gouvernorats.'],
  ];
  const Icone = ({ nom }) => <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline text-xl pointer-events-none">{nom}</span>;

  return (
    <div className="page flex items-center justify-center py-space-lg min-h-[calc(100vh-5rem)]">
      <div className="w-full max-w-3xl grid md:grid-cols-[0.9fr_1.1fr] rounded-[2rem] overflow-hidden bg-surface-container/70 backdrop-blur-2xl shadow-[0_24px_70px_rgba(0,0,0,0.55)] animate-fade-up">
        <aside className="hidden md:flex flex-col justify-center gap-space-lg p-space-xl relative overflow-hidden bg-gradient-to-br from-tertiary-container/55 via-secondary-container/40 to-primary-container/45 bg-animated-text animate-gradient">
          <span className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/10 blur-2xl animate-floaty" />
          <div className="space-y-space-xs relative">
            <h1 className="font-headline-xl text-2xl font-extrabold leading-tight text-white">Tous les événements de Tunisie, un seul compte.</h1>
          </div>
          <ul className="space-y-space-md relative">
            {AVANTAGES.map(([ico, titre, texte]) => (
              <li key={titre} className="flex items-center gap-space-sm">
                <span className="w-10 h-10 shrink-0 rounded-full bg-white/15 text-white flex items-center justify-center"><span className="material-symbols-outlined text-xl">{ico}</span></span>
                <div><p className="font-title-md text-sm font-bold text-white">{titre}</p><p className="font-body-sm text-white/75">{texte}</p></div>
              </li>
            ))}
          </ul>
        </aside>

        <main className="flex items-center justify-center p-space-lg sm:p-space-xl">
          <div className="w-full max-w-sm space-y-space-md">
            <div className="space-y-1">
              <h2 className="font-headline-lg text-2xl font-extrabold text-on-surface">{mode === 'connexion' ? 'Bon retour' : 'Créer votre compte'}</h2>
              <p className="font-body-md text-sm text-on-surface-variant">{mode === 'connexion' ? 'Connectez-vous pour retrouver vos billets.' : 'Gratuit, quelques secondes suffisent.'}</p>
            </div>

            <div className="flex bg-surface-container-lowest/60 p-1 rounded-full">
              {[['connexion', 'Connexion'], ['inscription', 'Inscription']].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => { setMode(id); setErreur(''); }}
                  className={`flex-1 py-2 text-sm rounded-full font-label-lg transition-all cursor-pointer ${mode === id ? 'bg-gradient-to-r from-tertiary-container to-primary-container text-white shadow-md' : 'text-on-surface-variant hover:text-on-surface'}`}
                >
                  {label}
                </button>
              ))}
            </div>

            <form onSubmit={soumettre} className="space-y-space-sm">
              {mode === 'inscription' && (
                <div className="relative"><Icone nom="person" /><input className={CHAMP} placeholder="Nom complet" aria-label="Nom complet" autoComplete="name" required maxLength={100} value={f.nom} onChange={maj('nom')} /></div>
              )}
              <div className="relative"><Icone nom="mail" /><input className={CHAMP} type="email" placeholder="Email" aria-label="Email" autoComplete="email" required maxLength={191} value={f.email} onChange={maj('email')} /></div>
              <div className="relative">
                <Icone nom="lock" />
                <input
                  className={`${CHAMP} pr-12`}
                  type={voir ? 'text' : 'password'}
                  placeholder={mode === 'inscription' ? 'Mot de passe (8 caractères min.)' : 'Mot de passe'}
                  aria-label="Mot de passe"
                  autoComplete={mode === 'inscription' ? 'new-password' : 'current-password'}
                  required
                  minLength={mode === 'inscription' ? 8 : undefined}
                  maxLength={72}
                  value={f.motDePasse}
                  onChange={maj('motDePasse')}
                />
                <button type="button" onClick={() => setVoir((v) => !v)} aria-label={voir ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="absolute right-3 top-1/2 -translate-y-1/2 text-outline hover:text-on-surface cursor-pointer">
                  <span className="material-symbols-outlined text-xl">{voir ? 'visibility_off' : 'visibility'}</span>
                </button>
              </div>
              {mode === 'connexion' && (
                <div className="text-right -mt-1"><Link to="/mot-de-passe-oublie" className="font-label-md text-sm text-tertiary hover:underline">Mot de passe oublié ?</Link></div>
              )}
              {erreur && (
                <p role="alert" className="flex items-center gap-1 px-space-sm py-space-xs rounded-2xl bg-error-container/30 text-error font-label-md">
                  <span className="material-symbols-outlined text-base">error</span>{erreur}
                </p>
              )}
              <button
                type="submit"
                disabled={envoi}
                className="w-full py-3 rounded-full font-label-lg text-base text-on-tertiary font-bold bg-gradient-to-r from-tertiary-container via-tertiary to-secondary bg-animated-text animate-gradient shadow-[0_0_24px_rgba(76,215,246,0.4)] hover:scale-[1.02] disabled:opacity-60 transition-all cursor-pointer"
              >
                {envoi ? 'Patientez…' : mode === 'connexion' ? 'Se connecter' : 'Créer mon compte'}
              </button>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}
