import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../../services/api.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useConfirm } from '../../context/ConfirmContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { statsPlateforme } from '../../services/stats.js';
import { reservationsAdmin } from '../../services/billets.js';
import { referentiel } from '../../services/refs.js';
import { Chargement, Erreur, Vide } from '../../components/common/Etat.jsx';

const CARTE = 'bg-surface-container-low rounded-xl p-space-md shadow-lg';
const TH = 'p-space-sm';
const CHAMP = 'bg-surface-container px-space-sm py-1.5 rounded-lg text-on-surface font-body-sm text-body-sm focus:outline-none focus:ring-1 focus:ring-tertiary';
const BTN = 'px-space-sm py-1 rounded-lg bg-surface-container text-on-surface hover:text-tertiary font-label-sm text-label-sm font-bold transition-colors';
const ONGLETS = [['stats', 'Statistiques'], ['utilisateurs', 'Utilisateurs'], ['evenements', 'Modération'], ['reservations', 'Réservations'], ['categories', 'Catégories'], ['lieux', 'Lieux'], ['sources', 'Sources']];

const fmtDate = (iso) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));

function Stat({ icone, valeur, label }) {
  return (
    <div className={`${CARTE} flex items-center gap-space-sm`}>
      <div className="w-12 h-12 rounded-lg bg-surface-container flex items-center justify-center text-tertiary"><span className="material-symbols-outlined">{icone}</span></div>
      <div><div className="font-headline-md text-headline-md font-extrabold text-on-surface">{valeur}</div><div className="font-label-md text-on-surface-variant">{label}</div></div>
    </div>
  );
}

function Statistiques() {
  const { donnees: s, chargement, erreur, recharger } = useAsync(statsPlateforme);
  if (chargement && !s) return <Chargement />;
  if (erreur) return <Erreur message={erreur} onRetry={recharger} />;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md">
      <Stat icone="group" valeur={s.utilisateurs.total} label={`Utilisateurs (${s.utilisateurs.organisateurs} organisateurs, ${s.utilisateurs.suspendus} suspendus)`} />
      <Stat icone="event" valeur={s.evenements.total} label={`Événements (${s.evenements.publies} publiés, ${s.evenements.rejetes} rejetés)`} />
      <Stat icone="confirmation_number" valeur={s.reservations.places} label={`Places réservées (${s.reservations.confirmees} réservations, ${s.reservations.annulees} annulées)`} />
      <Stat icone="payments" valeur={`${Number(s.reservations.revenu).toLocaleString('fr-FR')} TND`} label="Chiffre d'affaires réservé" />
      <Stat icone="qr_code_scanner" valeur={s.scans.valides} label={`Entrées validées (${s.scans.rejetes} scans rejetés)`} />
      <Stat icone="volunteer_activism" valeur={s.volontariat.missions} label={`Missions (${s.volontariat.candidaturesEnAttente} candidatures en attente)`} />
      <Stat icone="category" valeur={s.categories} label="Catégories" />
      <Stat icone="location_on" valeur={s.lieux} label="Lieux géolocalisés" />
    </div>
  );
}

function Utilisateurs() {
  const toast = useToast();
  const { utilisateur: moi } = useAuth();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const [etat, setEtat] = useState({ data: null, erreur: null });

  const charger = useCallback(async () => {
    try { setEtat({ data: await api.get(`/admin/utilisateurs${qs({ q, role, page, taille: 15 })}`), erreur: null }); }
    catch (err) { setEtat({ data: null, erreur: err.message }); }
  }, [q, role, page]);
  useEffect(() => { const t = setTimeout(charger, 250); return () => clearTimeout(t); }, [charger]);

  async function modifier(u, patch, msg) {
    try { await api.patch(`/admin/utilisateurs/${u.id}`, patch); toast(msg); charger(); }
    catch (err) { toast(err.message, 'erreur'); }
  }

  return (
    <div className="space-y-space-md">
      <div className="flex flex-wrap gap-space-sm">
        <input className={`${CHAMP} flex-1 min-w-[200px]`} placeholder="Rechercher (nom, e-mail, organisation)…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Rechercher un utilisateur" />
        <select className={CHAMP} value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filtrer par rôle">
          <option value="">Tous les rôles</option><option value="USER">Participants</option><option value="ORGANIZER">Organisateurs</option><option value="ADMIN">Administrateurs</option>
        </select>
      </div>
      {etat.erreur ? <Erreur message={etat.erreur} onRetry={charger} /> : !etat.data ? <Chargement /> : etat.data.elements.length === 0 ? <Vide icone="person_off" titre="Aucun utilisateur" /> : (
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead><tr className="text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider bg-surface-container-lowest/60">
              <th className={TH}>Utilisateur</th><th className={TH}>Rôle</th><th className={TH}>Statut</th><th className={TH}>Inscrit le</th><th className={`${TH} text-right`}>Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-surface-container-high/30">
              {etat.data.elements.map((u) => (
                <tr key={u.id} className="hover:bg-surface-container/60">
                  <td className={TH}><div className="font-bold text-on-surface">{u.nom}{u.organisateurVerifie && <span className="material-symbols-outlined text-xs text-tertiary align-middle ml-1" title="Organisateur vérifié">verified</span>}</div><div className="text-on-surface-variant">{u.email}{!u.emailVerifie && ' (non confirmé)'}</div></td>
                  <td className={TH}>
                    <select className={CHAMP} value={u.role} disabled={u.id === moi.id} aria-label={`Rôle de ${u.nom}`} onChange={(e) => modifier(u, { role: e.target.value }, 'Rôle modifié')}>
                      <option value="USER">Participant</option><option value="ORGANIZER">Organisateur</option><option value="ADMIN">Administrateur</option>
                    </select>
                  </td>
                  <td className={TH}><span className={u.statut === 'ACTIF' ? 'text-tertiary font-bold' : 'text-error font-bold'}>{u.statut === 'ACTIF' ? 'Actif' : 'Suspendu'}</span></td>
                  <td className={`${TH} whitespace-nowrap`}>{fmtDate(u.createdAt)}</td>
                  <td className={`${TH} text-right whitespace-nowrap`}>
                    {u.role === 'ORGANIZER' && <button className={`${BTN} mr-1`} onClick={() => modifier(u, { organisateurVerifie: !u.organisateurVerifie }, u.organisateurVerifie ? 'Vérification retirée' : 'Organisateur vérifié')}>{u.organisateurVerifie ? 'Retirer vérif.' : 'Vérifier'}</button>}
                    {u.id !== moi.id && <button className={`${BTN} ${u.statut === 'ACTIF' ? 'hover:text-error' : ''}`} onClick={() => modifier(u, { statut: u.statut === 'ACTIF' ? 'SUSPENDU' : 'ACTIF' }, u.statut === 'ACTIF' ? 'Compte suspendu' : 'Compte réactivé')}>{u.statut === 'ACTIF' ? 'Suspendre' : 'Réactiver'}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between pt-space-sm font-label-md text-on-surface-variant">
            <span>{etat.data.total} utilisateur{etat.data.total > 1 ? 's' : ''}</span>
            <div className="flex items-center gap-space-xs">
              <button className={BTN} disabled={page <= 1} onClick={() => setPage(page - 1)}>Précédent</button>
              <span>{etat.data.page} / {etat.data.totalPages}</span>
              <button className={BTN} disabled={page >= etat.data.totalPages} onClick={() => setPage(page + 1)}>Suivant</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const MODERATION = { APPROUVE: ['Approuvé', 'text-tertiary'], REJETE: ['Rejeté', 'text-error'], EN_ATTENTE: ['En attente', 'text-primary'] };

function Moderation() {
  const toast = useToast();
  const [filtre, setFiltre] = useState('');
  const [etat, setEtat] = useState({ data: null, erreur: null });
  const charger = useCallback(async () => {
    try { setEtat({ data: await api.get(`/admin/evenements${qs({ moderation: filtre, taille: 50, tri: 'recent' })}`), erreur: null }); }
    catch (err) { setEtat({ data: null, erreur: err.message }); }
  }, [filtre]);
  useEffect(() => { charger(); }, [charger]);

  async function decider(e, decision) {
    try { await api.patch(`/admin/evenements/${e.id}/moderation`, { decision }); toast(decision === 'REJETE' ? 'Événement rejeté' : 'Événement approuvé'); charger(); }
    catch (err) { toast(err.message, 'erreur'); }
  }

  return (
    <div className="space-y-space-md">
      <select className={CHAMP} value={filtre} onChange={(e) => setFiltre(e.target.value)} aria-label="Filtrer par modération">
        <option value="">Tous les événements</option><option value="EN_ATTENTE">En attente</option><option value="APPROUVE">Approuvés</option><option value="REJETE">Rejetés</option>
      </select>
      {etat.erreur ? <Erreur message={etat.erreur} onRetry={charger} /> : !etat.data ? <Chargement /> : etat.data.elements.length === 0 ? <Vide titre="Aucun événement" /> : (
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead><tr className="text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider bg-surface-container-lowest/60">
              <th className={TH}>Événement</th><th className={TH}>Organisateur</th><th className={TH}>Date</th><th className={TH}>Places</th><th className={TH}>Modération</th><th className={`${TH} text-right`}>Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-surface-container-high/30">
              {etat.data.elements.map((e) => (
                <tr key={e.id} className="hover:bg-surface-container/60">
                  <td className={`${TH} font-bold text-on-surface`}><Link className="hover:text-primary" to={`/evenements/${e.id}`}>{e.titre}</Link>{!e.publie && <span className="ml-1 text-on-surface-variant font-normal">(dépublié)</span>}</td>
                  <td className={TH}>{e.organisateurNom ?? '—'}</td>
                  <td className={`${TH} whitespace-nowrap`}>{fmtDate(e.dateDebut)}</td>
                  <td className={`${TH} whitespace-nowrap`}>{e.placesReservees} / {e.capacite}</td>
                  <td className={`${TH} font-bold ${MODERATION[e.moderation][1]}`}>{MODERATION[e.moderation][0]}</td>
                  <td className={`${TH} text-right whitespace-nowrap`}>
                    {e.moderation !== 'APPROUVE' && <button className={`${BTN} mr-1`} onClick={() => decider(e, 'APPROUVE')}>Approuver</button>}
                    {e.moderation !== 'REJETE' && <button className={`${BTN} hover:text-error`} onClick={() => decider(e, 'REJETE')}>Rejeter</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- referentiels (categories, lieux, sources)
// Definition des colonnes / champs de chaque referentiel. `type` = segment d'URL de l'API.
const REFERENTIELS = {
  categories: {
    titre: 'Catégories',
    champs: [{ cle: 'nom', label: 'Nom', requis: true, max: 100 }],
  },
  lieux: {
    titre: 'Lieux géolocalisés',
    champs: [
      { cle: 'nom', label: 'Nom', requis: true, max: 150 },
      { cle: 'ville', label: 'Ville', requis: true, max: 100 },
      { cle: 'adresse', label: 'Adresse', max: 255 },
      { cle: 'latitude', label: 'Latitude', nombre: true },
      { cle: 'longitude', label: 'Longitude', nombre: true },
      { cle: 'region', label: 'Région (auto si vide)', max: 30, liste: ['', 'grand-tunis', 'nord', 'cap-bon', 'sahel', 'sud'] },
    ],
  },
  sources: {
    titre: 'Sources',
    champs: [
      { cle: 'nom', label: 'Nom', requis: true, max: 100 },
      { cle: 'url', label: 'URL', max: 255 },
    ],
  },
};

const vide = (champs) => Object.fromEntries(champs.map((c) => [c.cle, '']));
const versCorps = (champs, f) => Object.fromEntries(champs.map((c) => {
  const v = String(f[c.cle] ?? '').trim();
  return [c.cle, v === '' ? null : c.nombre ? Number(v) : v];
}));

// CRUD generique : liste + ajout + edition en ligne + suppression (409 si l'element est utilise)
function Referentiel({ type }) {
  const { titre, champs } = REFERENTIELS[type];
  const toast = useToast();
  const confirmer = useConfirm();
  const lister = useCallback(() => api.get(`/${type}`), [type]);
  const { donnees, chargement, erreur, recharger } = useAsync(lister, []);
  const [nouveau, setNouveau] = useState(vide(champs));
  const [edition, setEdition] = useState(null); // { id, ...valeurs }

  async function ajouter(e) {
    e.preventDefault();
    try {
      await referentiel.creer(type, versCorps(champs, nouveau));
      setNouveau(vide(champs));
      toast('Élément ajouté');
      recharger();
    } catch (err) { toast(err.message, 'erreur'); }
  }
  async function enregistrer(e) {
    e.preventDefault();
    try {
      await referentiel.modifier(type, edition.id, versCorps(champs, edition));
      setEdition(null);
      toast('Élément modifié');
      recharger();
    } catch (err) { toast(err.message, 'erreur'); }
  }
  async function supprimer(item) {
    if (!(await confirmer({ titre: 'Supprimer cet élément ?', message: `« ${item.nom} » sera supprimé (impossible s'il est encore utilisé).`, bouton: 'Supprimer', danger: true }))) return;
    try {
      await referentiel.supprimer(type, item.id);
      toast('Élément supprimé');
      recharger();
    } catch (err) { toast(err.message, 'erreur'); } // ex. « des éléments dépendants existent »
  }

  const champ = (c, valeurs, maj, prefixe) => (
    c.liste ? (
      <select key={c.cle} aria-label={c.label} className={CHAMP} value={valeurs[c.cle] ?? ''} onChange={(e) => maj({ ...valeurs, [c.cle]: e.target.value })}>
        {c.liste.map((o) => <option key={o} value={o}>{o || 'Région : auto'}</option>)}
      </select>
    ) : (
      <input
        key={c.cle}
        id={`${prefixe}-${c.cle}`}
        aria-label={c.label}
        placeholder={c.label}
        className={CHAMP}
        required={c.requis}
        maxLength={c.max}
        type={c.nombre ? 'number' : 'text'}
        step={c.nombre ? 'any' : undefined}
        value={valeurs[c.cle] ?? ''}
        onChange={(e) => maj({ ...valeurs, [c.cle]: e.target.value })}
      />
    )
  );

  return (
    <div className="space-y-space-md">
      <h2 className="font-title-md text-title-md font-bold text-on-surface">{titre}</h2>
      <form onSubmit={ajouter} className="flex flex-wrap gap-space-sm">
        {champs.map((c) => champ(c, nouveau, setNouveau, `add-${type}`))}
        <button className="px-space-md py-1.5 rounded-lg bg-tertiary-container text-on-tertiary font-label-md font-bold hover:brightness-110">Ajouter</button>
      </form>
      {chargement && donnees.length === 0 ? <Chargement /> : erreur ? <Erreur message={erreur} onRetry={recharger} /> : donnees.length === 0 ? <Vide titre="Aucun élément" /> : (
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead><tr className="text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider bg-surface-container-lowest/60">
              {champs.map((c) => <th key={c.cle} className={TH}>{c.label.replace(' (auto si vide)', '')}</th>)}
              <th className={`${TH} text-right`}>Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-surface-container-high/30">
              {donnees.map((item) => (edition?.id === item.id ? (
                <tr key={item.id} className="bg-surface-container/60">
                  <td colSpan={champs.length + 1} className={TH}>
                    <form onSubmit={enregistrer} className="flex flex-wrap gap-space-sm items-center">
                      {champs.map((c) => champ(c, edition, setEdition, `ed-${type}`))}
                      <button className="px-space-md py-1.5 rounded-lg bg-tertiary-container text-on-tertiary font-label-md font-bold">Enregistrer</button>
                      <button type="button" className={BTN} onClick={() => setEdition(null)}>Annuler</button>
                    </form>
                  </td>
                </tr>
              ) : (
                <tr key={item.id} className="hover:bg-surface-container/60">
                  {champs.map((c) => <td key={c.cle} className={`${TH} text-on-surface`}>{item[c.cle] ?? '—'}</td>)}
                  <td className={`${TH} text-right whitespace-nowrap`}>
                    <button aria-label={`Modifier ${item.nom}`} className="p-1.5 rounded-lg bg-surface-container text-on-surface-variant hover:text-tertiary mr-1" onClick={() => setEdition({ ...vide(champs), ...Object.fromEntries(champs.map((c) => [c.cle, item[c.cle] ?? ''])), id: item.id })}>
                      <span className="material-symbols-outlined text-base">edit</span>
                    </button>
                    <button aria-label={`Supprimer ${item.nom}`} className="p-1.5 rounded-lg bg-surface-container text-on-surface-variant hover:text-error" onClick={() => supprimer(item)}>
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </td>
                </tr>
              )))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- suivi des reservations (GET /admin/reservations)
const STATUTS_RESA = { CONFIRMEE: ['Confirmée', 'text-tertiary'], ANNULEE: ['Annulée', 'text-error'] };
const PAIEMENTS = { GRATUIT: 'Gratuit', EN_ATTENTE: 'À régler', PAYE: 'Payé' };

function Reservations() {
  const [statut, setStatut] = useState('');
  const [page, setPage] = useState(1);
  const [etat, setEtat] = useState({ data: null, erreur: null });
  const charger = useCallback(async () => {
    try { setEtat({ data: await reservationsAdmin({ statut, page, taille: 20 }), erreur: null }); }
    catch (err) { setEtat({ data: null, erreur: err.message }); }
  }, [statut, page]);
  useEffect(() => { charger(); }, [charger]);

  return (
    <div className="space-y-space-md">
      <select className={CHAMP} value={statut} onChange={(e) => { setStatut(e.target.value); setPage(1); }} aria-label="Filtrer par statut">
        <option value="">Toutes les réservations</option><option value="CONFIRMEE">Confirmées</option><option value="ANNULEE">Annulées</option>
      </select>
      {etat.erreur ? <Erreur message={etat.erreur} onRetry={charger} /> : !etat.data ? <Chargement /> : etat.data.elements.length === 0 ? <Vide icone="confirmation_number" titre="Aucune réservation" /> : (
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead><tr className="text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider bg-surface-container-lowest/60">
              <th className={TH}>Participant</th><th className={TH}>Événement</th><th className={TH}>Billet</th><th className={TH}>Places</th><th className={TH}>Montant</th><th className={TH}>Statut</th><th className={TH}>Date</th>
            </tr></thead>
            <tbody className="divide-y divide-surface-container-high/30">
              {etat.data.elements.map((r) => (
                <tr key={r.id} className="hover:bg-surface-container/60">
                  <td className={TH}><div className="font-bold text-on-surface">{r.utilisateurNom}</div><div className="text-on-surface-variant">{r.utilisateurEmail}</div></td>
                  <td className={TH}><Link className="hover:text-primary text-on-surface" to={`/evenements/${r.evenementId}`}>{r.evenementTitre}</Link></td>
                  <td className={`${TH} font-mono`}>{r.billet?.code ?? '—'}{r.billet?.statut === 'SCANNE' && <span className="ml-1 text-secondary font-sans font-bold">scanné</span>}</td>
                  <td className={TH}>{r.quantite}</td>
                  <td className={`${TH} whitespace-nowrap`}>{r.montantTotal > 0 ? `${r.montantTotal.toFixed(3)} TND` : 'Gratuit'} <span className="text-on-surface-variant">({PAIEMENTS[r.statutPaiement]})</span></td>
                  <td className={`${TH} font-bold ${STATUTS_RESA[r.statut][1]}`}>{STATUTS_RESA[r.statut][0]}</td>
                  <td className={`${TH} whitespace-nowrap`}>{fmtDate(r.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex items-center justify-between pt-space-sm font-label-md text-on-surface-variant">
            <span>{etat.data.total} réservation{etat.data.total > 1 ? 's' : ''}</span>
            <div className="flex items-center gap-space-xs">
              <button className={BTN} disabled={page <= 1} onClick={() => setPage(page - 1)}>Précédent</button>
              <span>{etat.data.page} / {etat.data.totalPages}</span>
              <button className={BTN} disabled={page >= etat.data.totalPages} onClick={() => setPage(page + 1)}>Suivant</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Admin() {
  const [onglet, setOnglet] = useState('stats');
  return (
    <div className="page py-space-lg space-y-space-lg">
      <div>
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface">Administration</h1>
        <p className="font-body-md text-on-surface-variant">Gestion des utilisateurs, modération des événements et référentiels de la plateforme.</p>
      </div>
      <div className="flex flex-wrap gap-space-xs">
        {ONGLETS.map(([id, label]) => (
          <button key={id} onClick={() => setOnglet(id)} className={`px-space-md py-1.5 rounded-full font-label-md text-label-md whitespace-nowrap ${onglet === id ? 'bg-tertiary text-on-tertiary font-bold shadow-[0_0_12px_rgba(76,215,246,0.5)]' : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'}`}>{label}</button>
        ))}
      </div>
      <div className={onglet === 'stats' ? '' : CARTE}>
        {onglet === 'stats' && <Statistiques />}
        {onglet === 'utilisateurs' && <Utilisateurs />}
        {onglet === 'evenements' && <Moderation />}
        {onglet === 'reservations' && <Reservations />}
        {['categories', 'lieux', 'sources'].includes(onglet) && <Referentiel key={onglet} type={onglet} />}
      </div>
    </div>
  );
}
