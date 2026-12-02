import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { volontariat } from '../services/volontariat.js';
import { useAsync } from '../hooks/useAsync.js';
import { Chargement, Erreur, Vide } from '../components/common/Etat.jsx';

const CHAMP = 'w-full bg-surface-container px-space-md py-2 rounded-lg text-on-surface placeholder:text-outline font-body-sm text-body-sm focus:outline-none focus:ring-1 focus:ring-tertiary';
const LABEL = 'font-label-md text-label-md text-on-surface-variant';
const DISPOS = ['Weekend complet (24h)', 'Samedi matin & dimanche', 'Plein temps (3 jours)', 'Soirées uniquement'];
const STATUT = {
  attente: ['En attente', 'bg-surface-container-high text-on-surface-variant'],
  accepte: ['Acceptée', 'bg-tertiary-container/40 text-tertiary'],
  refuse: ['Refusée', 'bg-error-container/40 text-error'],
};

// Missions de volontariat ouvertes (GET /missions) + candidatures de l'utilisateur (GET /candidatures/moi)
export default function Volontariat() {
  const { connecte } = useAuth();
  const toast = useToast();
  const confirmer = useConfirm();
  const charger = useCallback(async () => {
    const missions = await volontariat.missionsPubliques();
    const candidatures = connecte ? await volontariat.mesCandidatures() : [];
    return { missions, candidatures };
  }, [connecte]);
  const { donnees, chargement, erreur, recharger } = useAsync(charger, { missions: [], candidatures: [] });
  const [mission, setMission] = useState(null);
  const [f, setF] = useState({ etablissement: '', competences: '', dispo: DISPOS[0] });
  const [envoi, setEnvoi] = useState(false);
  const [err, setErr] = useState('');
  const maj = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function postuler(e) {
    e.preventDefault();
    setErr('');
    setEnvoi(true);
    try {
      await volontariat.postuler(mission.id, {
        etablissement: f.etablissement,
        competences: f.competences.split(',').map((c) => c.trim()).filter(Boolean),
        dispo: f.dispo,
      });
      toast('Candidature envoyée ! L’organisateur reviendra vers vous.');
      setMission(null);
      await recharger();
    } catch (error) {
      setErr(error.message);
    } finally {
      setEnvoi(false);
    }
  }

  async function retirer(c) {
    if (!(await confirmer({ titre: 'Retirer votre candidature ?', message: `Votre candidature pour « ${c.missionTitre} » sera supprimée.`, bouton: 'Retirer', danger: true }))) return;
    try {
      await volontariat.retirer(c.id);
      toast('Candidature retirée');
      await recharger();
    } catch (error) {
      toast(error.message, 'erreur');
    }
  }

  return (
    <div className="page py-space-lg space-y-space-lg">
      <div>
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface">Missions citoyennes</h1>
        <p className="font-body-md text-on-surface-variant">Rejoignez les équipes de bénévoles des événements : accueil, éco-responsabilité, assistance technique…</p>
      </div>

      {chargement && donnees.missions.length === 0 ? <Chargement texte="Chargement des missions…" /> : erreur ? (
        <div className="bg-surface-container-low rounded-xl"><Erreur message={erreur} onRetry={recharger} /></div>
      ) : (
        <>
          {connecte && donnees.candidatures.length > 0 && (
            <section className="bg-surface-container-low rounded-xl p-space-lg shadow-lg space-y-space-sm">
              <h2 className="font-title-md text-title-md font-bold text-on-surface">Mes candidatures</h2>
              {donnees.candidatures.map((c) => (
                <div key={c.id} className="bg-surface-container p-space-md rounded-xl flex flex-wrap items-center justify-between gap-space-sm">
                  <div>
                    <div className="font-title-md text-title-md font-bold text-on-surface">{c.missionTitre}</div>
                    <div className="font-body-sm text-on-surface-variant">{c.evenement} • {c.dispo}</div>
                  </div>
                  <div className="flex items-center gap-space-xs">
                    <span className={`px-space-xs py-0.5 rounded font-label-sm font-bold uppercase ${STATUT[c.statut][1]}`}>{STATUT[c.statut][0]}</span>
                    {c.statut === 'attente' && <button onClick={() => retirer(c)} className="px-space-sm py-1 rounded-lg bg-surface-container-high text-error font-label-sm font-bold hover:bg-error-container/30">Retirer</button>}
                  </div>
                </div>
              ))}
            </section>
          )}

          <section className="bg-surface-container-low rounded-xl p-space-lg shadow-lg space-y-space-md">
            <h2 className="font-title-md text-title-md font-bold text-on-surface">Missions ouvertes</h2>
            {donnees.missions.length === 0 ? (
              <Vide icone="volunteer_activism" titre="Aucune mission ouverte" texte="Revenez bientôt : les organisateurs publient régulièrement de nouvelles missions." />
            ) : donnees.missions.map((m) => {
              const restantes = m.quota - m.inscrits;
              return (
                <div key={m.id} className="bg-surface-container p-space-md rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-space-md hover:bg-surface-container-high transition-colors">
                  <div className="flex items-center gap-space-md">
                    <div className={`w-12 h-12 rounded-xl ${m.teinte} text-tertiary flex items-center justify-center`}><span className="material-symbols-outlined text-2xl">{m.icone}</span></div>
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-space-xs">
                        <span className="font-title-md text-title-md font-bold text-on-surface">{m.titre}</span>
                        <span className="px-2 py-0.5 rounded-full bg-tertiary-container/30 text-tertiary font-label-sm text-label-sm font-bold">{restantes <= 0 ? 'COMPLET' : `${restantes} place${restantes > 1 ? 's' : ''} restante${restantes > 1 ? 's' : ''}`}</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-space-md text-body-sm font-body-sm text-on-surface-variant">
                        <Link to={`/evenements/${m.evenementId}`} className="hover:text-tertiary">{m.evenement}</Link><span>•</span><span>{m.lieu}</span><span>•</span><span>{m.avantage}</span>
                      </div>
                    </div>
                  </div>
                  {m.maCandidatureStatut ? (
                    <span className={`self-end md:self-auto px-space-sm py-1 rounded font-label-sm font-bold uppercase ${STATUT[m.maCandidatureStatut][1]}`}>{STATUT[m.maCandidatureStatut][0]}</span>
                  ) : connecte ? (
                    <button disabled={restantes <= 0} onClick={() => { setErr(''); setMission(m); }} className="self-end md:self-auto px-space-md py-1.5 rounded-lg bg-tertiary-container text-on-tertiary font-label-md font-semibold hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm">volunteer_activism</span>Postuler
                    </button>
                  ) : (
                    <Link to="/connexion" state={{ from: '/volontariat' }} className="self-end md:self-auto px-space-md py-1.5 rounded-lg bg-surface-container-high text-on-surface font-label-md font-semibold hover:text-tertiary">Se connecter pour postuler</Link>
                  )}
                </div>
              );
            })}
          </section>
        </>
      )}

      {mission && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-space-md bg-surface-container-lowest/80 backdrop-blur-md overflow-y-auto" onClick={() => setMission(null)}>
          <form role="dialog" aria-modal="true" onSubmit={postuler} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-surface-container-low rounded-xl p-space-lg shadow-2xl space-y-space-md my-auto">
            <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Postuler : {mission.titre}</h3>
            <div className="space-y-1">
              <label className={LABEL} htmlFor="vo-etab">Établissement &amp; niveau</label>
              <input id="vo-etab" className={CHAMP} required maxLength={200} placeholder="Ex. INSAT • 3ème Génie Logiciel" value={f.etablissement} onChange={maj('etablissement')} />
            </div>
            <div className="space-y-1">
              <label className={LABEL} htmlFor="vo-comp">Compétences (séparées par des virgules)</label>
              <input id="vo-comp" className={CHAMP} placeholder="Ex. Python, Secourisme, Anglais" value={f.competences} onChange={maj('competences')} />
            </div>
            <div className="space-y-1">
              <label className={LABEL} htmlFor="vo-dispo">Disponibilité</label>
              <select id="vo-dispo" className={CHAMP} value={f.dispo} onChange={maj('dispo')}>{DISPOS.map((d) => <option key={d}>{d}</option>)}</select>
            </div>
            {err && <p role="alert" className="flex items-center gap-1 px-space-sm py-space-xs rounded-lg bg-error-container/30 text-error font-label-md"><span className="material-symbols-outlined text-base">error</span>{err}</p>}
            <div className="flex justify-end gap-space-sm">
              <button type="button" onClick={() => setMission(null)} className="px-space-md py-2 rounded-lg bg-surface-container text-on-surface font-label-md font-semibold">Annuler</button>
              <button type="submit" disabled={envoi} className="px-space-lg py-2 rounded-lg bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary font-label-md font-bold hover:brightness-110 disabled:opacity-60">{envoi ? 'Envoi…' : 'Envoyer ma candidature'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
