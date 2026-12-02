import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../services/auth.js';
import { useToast } from '../context/ToastContext.jsx';

const CHAMP = 'w-full bg-surface-container-lowest/80 pl-11 pr-space-md py-3 rounded-full text-[0.95rem] text-on-surface placeholder:text-outline font-body-md focus:outline-none focus:ring-2 focus:ring-tertiary transition-shadow';
const BOUTON = 'w-full py-3 rounded-full font-label-lg text-base text-on-tertiary font-bold bg-gradient-to-r from-tertiary-container via-tertiary to-secondary shadow-[0_0_24px_rgba(76,215,246,0.4)] hover:scale-[1.02] disabled:opacity-60 transition-all cursor-pointer';

function Carte({ titre, texte, children }) {
  return (
    <div className="page flex items-center justify-center py-space-lg min-h-[calc(100vh-5rem)]">
      <div className="w-full max-w-md rounded-[2rem] bg-surface-container/70 backdrop-blur-2xl shadow-[0_24px_70px_rgba(0,0,0,0.55)] p-space-xl space-y-space-md animate-fade-up">
        <div className="space-y-1">
          <h1 className="font-headline-lg text-2xl font-extrabold text-on-surface">{titre}</h1>
          {texte && <p className="font-body-md text-sm text-on-surface-variant">{texte}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}

const Icone = ({ nom }) => <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-outline text-xl pointer-events-none">{nom}</span>;
const Alerte = ({ children }) => (
  <p role="alert" className="flex items-center gap-1 px-space-sm py-space-xs rounded-2xl bg-error-container/30 text-error font-label-md">
    <span className="material-symbols-outlined text-base">error</span>{children}
  </p>
);

// POST /auth/mot-de-passe-oublie
export function MotDePasseOublie() {
  const [email, setEmail] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');

  async function soumettre(e) {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      const r = await authApi.motDePasseOublie(email);
      setMessage(r.message);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Carte titre="Mot de passe oublié" texte="Saisissez votre adresse e-mail : nous vous enverrons un lien pour choisir un nouveau mot de passe.">
      {message ? (
        <p className="px-space-sm py-space-sm rounded-2xl bg-tertiary-container/20 text-tertiary font-label-md">{message}</p>
      ) : (
        <form onSubmit={soumettre} className="space-y-space-sm">
          <div className="relative"><Icone nom="mail" /><input className={CHAMP} type="email" placeholder="Email" aria-label="Email" autoComplete="email" required maxLength={191} value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          {erreur && <Alerte>{erreur}</Alerte>}
          <button type="submit" disabled={envoi} className={BOUTON}>{envoi ? 'Patientez…' : 'Envoyer le lien'}</button>
        </form>
      )}
      <Link to="/connexion" className="block text-center font-label-md text-tertiary hover:underline">Retour à la connexion</Link>
    </Carte>
  );
}

// POST /auth/reinitialiser-mot-de-passe  (lien recu par e-mail : ?token=...)
export function ReinitialiserMotDePasse() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const navigate = useNavigate();
  const toast = useToast();
  const [mdp, setMdp] = useState('');
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState(token ? '' : 'Lien invalide : le jeton est manquant.');

  async function soumettre(e) {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      await authApi.reinitialiser(token, mdp);
      toast('Mot de passe modifié. Vous pouvez vous connecter.');
      navigate('/connexion', { replace: true });
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Carte titre="Nouveau mot de passe" texte="Choisissez un mot de passe d'au moins 8 caractères, avec une lettre et un chiffre.">
      <form onSubmit={soumettre} className="space-y-space-sm">
        <div className="relative"><Icone nom="lock" /><input className={CHAMP} type="password" placeholder="Nouveau mot de passe" aria-label="Nouveau mot de passe" autoComplete="new-password" required minLength={8} maxLength={72} value={mdp} onChange={(e) => setMdp(e.target.value)} /></div>
        {erreur && <Alerte>{erreur}</Alerte>}
        <button type="submit" disabled={envoi || !token} className={BOUTON}>{envoi ? 'Patientez…' : 'Enregistrer'}</button>
      </form>
      <Link to="/mot-de-passe-oublie" className="block text-center font-label-md text-tertiary hover:underline">Demander un nouveau lien</Link>
    </Carte>
  );
}

// POST /auth/verifier-email  (lien recu par e-mail : ?token=...)
export function VerifierEmail() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [etat, setEtat] = useState(token ? 'attente' : 'erreur');
  const [message, setMessage] = useState(token ? '' : 'Lien invalide : le jeton est manquant.');

  useEffect(() => {
    if (!token) return undefined;
    let actif = true;
    authApi.verifierEmail(token)
      .then((r) => { if (actif) { setEtat('ok'); setMessage(r.message); } })
      .catch((err) => { if (actif) { setEtat('erreur'); setMessage(err.message); } });
    return () => { actif = false; };
  }, [token]);

  return (
    <Carte titre="Confirmation de l'adresse e-mail">
      {etat === 'attente' && <p className="font-body-md text-on-surface-variant">Vérification en cours…</p>}
      {etat === 'ok' && <p className="px-space-sm py-space-sm rounded-2xl bg-tertiary-container/20 text-tertiary font-label-md">{message}</p>}
      {etat === 'erreur' && <Alerte>{message}</Alerte>}
      <Link to="/decouvrir" className={`${BOUTON} block text-center`}>Continuer</Link>
    </Carte>
  );
}
