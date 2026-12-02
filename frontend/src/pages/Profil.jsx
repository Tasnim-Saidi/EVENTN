import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { initiales, useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { authApi } from '../services/auth.js';
import { billets } from '../services/billets.js';
import { volontariat } from '../services/volontariat.js';
import { useAsync } from '../hooks/useAsync.js';

const ROLES = { USER: 'Participant', ORGANIZER: 'Organisateur', ADMIN: 'Administrateur' };
const CHAMP = 'w-full bg-surface-container px-space-md py-2 rounded-lg text-on-surface placeholder:text-outline font-body-sm text-body-sm focus:outline-none focus:ring-1 focus:ring-tertiary';
const LABEL = 'font-label-md text-label-md text-on-surface-variant';
const BOUTON = 'px-space-lg py-2 rounded-lg bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary font-label-md font-bold hover:brightness-110 disabled:opacity-60';
const Alerte = ({ children }) => (
  <p role="alert" className="flex items-center gap-1 px-space-sm py-space-xs rounded-lg bg-error-container/30 text-error font-label-md"><span className="material-symbols-outlined text-base">error</span>{children}</p>
);

// PUT /auth/moi : nom et organisation (affichee dans l'Espace Organisateur)
function InfosProfil() {
  const { utilisateur, rafraichir } = useAuth();
  const toast = useToast();
  const [f, setF] = useState({ nom: utilisateur.nom, organisation: utilisateur.organisation ?? '' });
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  async function soumettre(e) {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      await authApi.majProfil(f.nom.trim(), f.organisation.trim() || null);
      await rafraichir();
      toast('Profil mis à jour');
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={soumettre} className="bg-surface-container-low rounded-xl p-space-lg shadow-lg space-y-space-md">
      <h2 className="font-title-md text-title-md font-bold text-on-surface">Mes informations</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
        <div className="space-y-1">
          <label className={LABEL} htmlFor="pf-nom">Nom complet</label>
          <input id="pf-nom" className={CHAMP} required maxLength={100} value={f.nom} onChange={(e) => setF({ ...f, nom: e.target.value })} />
        </div>
        <div className="space-y-1">
          <label className={LABEL} htmlFor="pf-org">Organisation (optionnel)</label>
          <input id="pf-org" className={CHAMP} maxLength={150} placeholder="Ex. Club Robotique ENICarthage" value={f.organisation} onChange={(e) => setF({ ...f, organisation: e.target.value })} />
        </div>
      </div>
      {erreur && <Alerte>{erreur}</Alerte>}
      <div className="flex justify-end"><button type="submit" disabled={envoi} className={BOUTON}>{envoi ? 'Enregistrement…' : 'Enregistrer'}</button></div>
    </form>
  );
}

// POST /auth/changer-mot-de-passe
function MotDePasse() {
  const toast = useToast();
  const [f, setF] = useState({ ancien: '', nouveau: '', confirmation: '' });
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');

  async function soumettre(e) {
    e.preventDefault();
    setErreur('');
    if (f.nouveau !== f.confirmation) {
      setErreur('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }
    setEnvoi(true);
    try {
      await authApi.changerMotDePasse(f.ancien, f.nouveau);
      setF({ ancien: '', nouveau: '', confirmation: '' });
      toast('Mot de passe modifié');
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <form onSubmit={soumettre} className="bg-surface-container-low rounded-xl p-space-lg shadow-lg space-y-space-md">
      <h2 className="font-title-md text-title-md font-bold text-on-surface">Changer le mot de passe</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-md">
        <div className="space-y-1">
          <label className={LABEL} htmlFor="pw-old">Mot de passe actuel</label>
          <input id="pw-old" type="password" autoComplete="current-password" className={CHAMP} required value={f.ancien} onChange={(e) => setF({ ...f, ancien: e.target.value })} />
        </div>
        <div className="space-y-1">
          <label className={LABEL} htmlFor="pw-new">Nouveau (8 car. min.)</label>
          <input id="pw-new" type="password" autoComplete="new-password" className={CHAMP} required minLength={8} maxLength={72} value={f.nouveau} onChange={(e) => setF({ ...f, nouveau: e.target.value })} />
        </div>
        <div className="space-y-1">
          <label className={LABEL} htmlFor="pw-conf">Confirmation</label>
          <input id="pw-conf" type="password" autoComplete="new-password" className={CHAMP} required minLength={8} maxLength={72} value={f.confirmation} onChange={(e) => setF({ ...f, confirmation: e.target.value })} />
        </div>
      </div>
      {erreur && <Alerte>{erreur}</Alerte>}
      <div className="flex justify-end"><button type="submit" disabled={envoi} className={BOUTON}>{envoi ? 'Modification…' : 'Modifier le mot de passe'}</button></div>
    </form>
  );
}

export default function Profil() {
  const { utilisateur, deconnexion } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [envoi, setEnvoi] = useState(false);

  const compteurs = useCallback(async () => {
    const [b, c] = await Promise.all([billets.lister(), volontariat.mesCandidatures()]);
    return {
      nbBillets: b.filter((x) => x.statut !== 'annule').reduce((n, x) => n + x.quantite, 0),
      nbCand: c.length,
    };
  }, []);
  const { donnees } = useAsync(compteurs, { nbBillets: 0, nbCand: 0 });

  const cartes = [
    { icone: 'confirmation_number', valeur: donnees.nbBillets, label: 'Pass réservés', to: '/billetterie-qr' },
    { icone: 'volunteer_activism', valeur: donnees.nbCand, label: 'Candidatures bénévole', to: '/volontariat' },
  ];

  async function renvoyer() {
    setEnvoi(true);
    try {
      await authApi.renvoyerVerification();
      toast('E-mail de confirmation envoyé');
    } catch (err) {
      toast(err.message, 'erreur');
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="w-full px-gutter py-space-lg max-w-3xl mx-auto space-y-space-lg">
      <section className="bg-surface-container-low rounded-xl p-space-lg shadow-xl flex flex-col sm:flex-row items-center gap-space-md">
        <span className="w-20 h-20 rounded-full bg-tertiary-container text-on-tertiary font-headline-md text-headline-md font-bold flex items-center justify-center shadow-[0_0_20px_#4cd7f6]">
          {initiales(utilisateur.nom)}
        </span>
        <div className="text-center sm:text-left flex-1">
          <h1 className="font-headline-md text-headline-md font-bold text-on-surface">{utilisateur.nom}</h1>
          <p className="font-body-md text-on-surface-variant">{utilisateur.email}</p>
          <p className="font-label-md text-tertiary font-semibold">{ROLES[utilisateur.role] ?? utilisateur.role}</p>
        </div>
        <button
          onClick={() => deconnexion().then(() => navigate('/decouvrir'))}
          className="px-space-md py-2 rounded-lg bg-surface-container text-error font-label-md font-bold hover:bg-error-container/30 flex items-center gap-1"
        >
          <span className="material-symbols-outlined text-base">logout</span>Déconnexion
        </button>
      </section>

      {!utilisateur.emailVerifie && (
        <section className="flex flex-wrap items-center justify-between gap-space-sm px-space-md py-space-sm rounded-xl bg-primary-container/20 text-primary font-label-md">
          <span className="flex items-center gap-1"><span className="material-symbols-outlined text-base">mark_email_unread</span>Adresse e-mail non confirmée.</span>
          <button disabled={envoi} onClick={renvoyer} className="px-space-md py-1 rounded-lg bg-surface-container-high text-on-surface font-bold hover:bg-surface-container-highest disabled:opacity-60">Renvoyer le lien</button>
        </section>
      )}

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-space-md">
        {cartes.map((c) => (
          <Link key={c.label} to={c.to} className="bg-surface-container-low rounded-xl p-space-md shadow-lg flex items-center gap-space-sm hover:bg-surface-container transition-colors">
            <div className="w-12 h-12 rounded-lg bg-surface-container flex items-center justify-center text-tertiary"><span className="material-symbols-outlined">{c.icone}</span></div>
            <div>
              <div className="font-headline-md text-headline-md font-extrabold text-on-surface">{c.valeur}</div>
              <div className="font-label-md text-on-surface-variant">{c.label}</div>
            </div>
          </Link>
        ))}
      </section>

      <InfosProfil />
      <MotDePasse />

      <Link to="/espace-organisateur" className="block bg-gradient-to-r from-secondary-container/60 to-tertiary-container/40 rounded-xl p-space-md shadow-lg hover:brightness-110 transition-all">
        <div className="flex items-center gap-space-sm">
          <span className="material-symbols-outlined text-3xl text-tertiary">dashboard</span>
          <div className="flex-1">
            <div className="font-title-md text-title-md font-bold text-on-surface">{utilisateur.role === 'USER' ? 'Devenir organisateur' : 'Espace Organisateur'}</div>
            <div className="font-body-sm text-on-surface-variant">{utilisateur.role === 'USER' ? 'Publiez vos propres événements, vendez des billets et recrutez des bénévoles.' : 'Pilotez vos événements, vos équipes et vos accès.'}</div>
          </div>
          <span className="material-symbols-outlined text-on-surface-variant">arrow_forward</span>
        </div>
      </Link>

      {utilisateur.role === 'ADMIN' && (
        <Link to="/admin" className="block bg-surface-container-low rounded-xl p-space-md shadow-lg hover:bg-surface-container transition-colors">
          <div className="flex items-center gap-space-sm">
            <span className="material-symbols-outlined text-3xl text-primary">admin_panel_settings</span>
            <div className="flex-1">
              <div className="font-title-md text-title-md font-bold text-on-surface">Administration</div>
              <div className="font-body-sm text-on-surface-variant">Utilisateurs, modération des événements, statistiques de la plateforme.</div>
            </div>
            <span className="material-symbols-outlined text-on-surface-variant">arrow_forward</span>
          </div>
        </Link>
      )}
    </div>
  );
}
