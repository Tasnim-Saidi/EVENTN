import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { dateLongue, heure, prixTexte, supprimerEvenement, trouverEvenement } from '../services/evenements.js';
import { volontariat } from '../services/volontariat.js';
import { compteARebours, lienItineraire, partager, remplissage, telechargerIcs, TON_BADGE } from '../services/partage.js';
import ReservationModal from '../components/common/ReservationModal.jsx';
import SafeImg from '../components/SafeImg.jsx';
import useReservation from '../hooks/useReservation.js';
import { versCarte } from '../services/accueil.js';
import { titreDocument } from '../components/common/TitrePage.jsx';
import { Chargement, Erreur } from '../components/common/Etat.jsx';

function Info({ icone, couleur = 'text-tertiary', titre, children }) {
  return (
    <div className="p-space-md rounded-xl bg-surface-container flex flex-col gap-1">
      <div className={`flex items-center gap-1 ${couleur}`}>
        <span className="material-symbols-outlined text-sm">{icone}</span>
        <span className="font-label-sm text-label-sm font-semibold">{titre}</span>
      </div>
      <div className="font-title-md text-title-md font-bold text-on-surface">{children}</div>
    </div>
  );
}

const ACTION = 'inline-flex items-center gap-1.5 px-space-md py-2 rounded-full bg-surface-container-high/80 backdrop-blur-md text-on-surface font-label-md text-label-md font-semibold hover:bg-surface-container-highest hover:text-tertiary transition-colors';

export default function EvenementDetail() {
  const { id } = useParams();
  const { utilisateur, estAdmin } = useAuth();
  const toast = useToast();
  const confirmer = useConfirm();
  const navigate = useNavigate();
  const [etat, setEtat] = useState({ chargement: true, evenement: null, erreur: null, introuvable: false });
  const [missions, setMissions] = useState([]);
  const reservation = useReservation();

  const charger = useCallback(async () => {
    setEtat((e) => ({ ...e, chargement: true, erreur: null, introuvable: false }));
    try {
      const { evenement } = await trouverEvenement(id);
      setEtat({ chargement: false, evenement, erreur: null, introuvable: false });
      volontariat.missionsPubliques(evenement.id).then(setMissions).catch(() => setMissions([]));
    } catch (err) {
      setEtat({ chargement: false, evenement: null, erreur: err.message, introuvable: err.status === 404 });
    }
  }, [id]);
  useEffect(() => { charger(); }, [charger]);

  const { chargement, evenement: e, erreur, introuvable } = etat;
  useEffect(() => { if (e) titreDocument(e.titre); }, [e]);
  const carte = useMemo(() => (e ? versCarte(e) : null), [e]);

  async function supprimer() {
    const ok = await confirmer({ titre: "Supprimer l'événement ?", message: `« ${e.titre} » sera définitivement supprimé.`, bouton: 'Supprimer', danger: true });
    if (!ok) return;
    try {
      await supprimerEvenement(e.id);
      toast('Événement supprimé');
      navigate('/decouvrir');
    } catch (err) {
      toast(err.message, 'erreur');
    }
  }

  async function partagerEvenement() {
    const r = await partager({ titre: e.titre, url: `${window.location.origin}/evenements/${e.id}` });
    if (r === 'copie') toast('Lien copié dans le presse-papiers');
  }

  if (chargement) return <Chargement texte="Chargement de l'événement…" />;
  if (erreur) {
    return (
      <div className="w-full px-gutter py-space-xl text-center space-y-space-md">
        <Erreur message={introuvable ? "Cet événement n'existe pas ou a été supprimé." : erreur} onRetry={introuvable ? undefined : charger} />
        <Link to="/decouvrir" className="inline-flex px-space-md py-2 rounded-lg bg-tertiary-container text-on-tertiary font-label-md font-bold">Retour aux événements</Link>
      </div>
    );
  }

  const cr = compteARebours(e.debut, e.fin);
  const rem = remplissage(e.reservees, e.jauge);
  const termine = cr.ton === 'passe';
  const reservable = !termine && !rem.complet;
  const proprietaire = utilisateur && (estAdmin || e.organisateurId === utilisateur.id);
  const ouvrir = () => reservation.openModal(carte.reservation);
  const libelleBouton = termine ? 'Événement terminé' : rem.complet ? 'Complet' : e.gratuit ? "S'inscrire (Pass QR)" : 'Réserver (Pass QR)';

  return (
    <div className="w-full flex flex-col pb-28 xl:pb-0">
      {/* ---------- En-tete visuel ---------- */}
      <section className="relative w-full overflow-hidden min-h-[340px] md:min-h-[400px] flex items-end">
        <SafeImg alt={e.titre} src={carte.image.src} className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/75 to-surface/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-surface/80 via-transparent to-transparent" />
        <div className="page relative w-full pt-space-lg pb-space-lg space-y-space-sm">
          <Link to="/decouvrir" className="inline-flex items-center gap-1 font-label-md text-on-surface-variant hover:text-on-surface">
            <span className="material-symbols-outlined text-base">arrow_back</span>Tous les événements
          </Link>
          <div className="flex flex-wrap items-center gap-space-xs">
            <span className="px-space-sm py-0.5 rounded-full bg-tertiary-container text-on-tertiary-container font-label-sm text-label-sm font-bold">{e.categorie.nom}</span>
            <span className={`px-space-sm py-0.5 rounded-full font-label-sm text-label-sm font-bold ${TON_BADGE[cr.ton]}`}>{cr.texte}</span>
            {e.gratuit && <span className="px-space-sm py-0.5 rounded-full bg-secondary-container/70 text-on-surface font-label-sm text-label-sm font-bold">Gratuit</span>}
            {rem.alerte && <span className="px-space-sm py-0.5 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm font-bold">{rem.libelle}</span>}
          </div>
          <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface leading-tight drop-shadow-md max-w-4xl">{e.titre}</h1>
          <p className="font-body-lg text-body-md text-on-surface-variant flex items-center gap-1">
            <span className="material-symbols-outlined text-primary">location_on</span>{e.lieu.nom}, {e.lieu.ville}
            {e.organisateurNom && <span className="hidden sm:inline text-outline"> • par {e.organisateurNom}</span>}
          </p>
          <div className="flex flex-wrap gap-space-xs pt-space-xs">
            <button onClick={partagerEvenement} className={ACTION}><span className="material-symbols-outlined text-base">share</span>Partager</button>
            <button onClick={() => telechargerIcs({ id: e.id, titre: e.titre, description: e.description, debut: e.debut, fin: e.fin, lieu: `${e.lieu.nom}, ${e.lieu.ville}` })} className={ACTION}>
              <span className="material-symbols-outlined text-base">event</span>Ajouter au calendrier
            </button>
            <a href={lienItineraire(e.lieu)} target="_blank" rel="noopener noreferrer" className={ACTION}><span className="material-symbols-outlined text-base">directions</span>Itinéraire</a>
          </div>
        </div>
      </section>

      <section className="page py-space-lg">
        <div className="mx-auto grid grid-cols-1 xl:grid-cols-12 gap-space-lg">
          <div className="xl:col-span-8 space-y-space-md">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-space-sm">
              <Info icone="calendar_month" titre="Début"><span className="capitalize">{dateLongue(e.debut)}</span><div className="font-label-md text-on-surface-variant font-normal">{heure(e.debut)}</div></Info>
              <Info icone="event_available" couleur="text-secondary" titre="Fin">
                {e.fin ? (<><span className="capitalize">{dateLongue(e.fin)}</span><div className="font-label-md text-on-surface-variant font-normal">{heure(e.fin)}</div></>) : 'Non précisée'}
              </Info>
              <Info icone="pin_drop" couleur="text-primary" titre="Adresse">
                {e.lieu.nom}<div className="font-label-md text-on-surface-variant font-normal">{[e.lieu.adresse, e.lieu.ville].filter(Boolean).join(', ')}</div>
              </Info>
            </div>

            <div className="bg-surface-container-low rounded-xl p-space-lg shadow-lg space-y-space-sm">
              <h2 className="font-title-md text-title-md font-bold text-on-surface">À propos</h2>
              <p className="font-body-md text-body-md text-on-surface-variant whitespace-pre-line">{e.description || "Aucune description n'a été renseignée pour cet événement."}</p>
            </div>

            {missions.length > 0 && (
              <div className="bg-surface-container-low rounded-xl p-space-lg shadow-lg space-y-space-sm">
                <div className="flex items-center justify-between gap-space-sm">
                  <h2 className="font-title-md text-title-md font-bold text-on-surface flex items-center gap-1">
                    <span className="material-symbols-outlined text-tertiary">volunteer_activism</span>Devenir bénévole sur cet événement
                  </h2>
                  <Link to="/volontariat" className="font-label-md text-tertiary hover:underline shrink-0">Postuler →</Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-sm">
                  {missions.map((m) => (
                    <Link key={m.id} to="/volontariat" className="p-space-sm rounded-xl bg-surface-container hover:bg-surface-container-high transition-colors flex items-center gap-space-sm">
                      <span className={`w-10 h-10 shrink-0 rounded-lg ${m.teinte} text-tertiary flex items-center justify-center`}><span className="material-symbols-outlined">{m.icone}</span></span>
                      <div className="min-w-0">
                        <div className="font-label-md text-label-md font-bold text-on-surface truncate">{m.titre}</div>
                        <div className="font-label-sm text-label-sm text-on-surface-variant">{Math.max(0, m.quota - m.inscrits)} poste{m.quota - m.inscrits > 1 ? 's' : ''} libre{m.quota - m.inscrits > 1 ? 's' : ''} • {m.avantage}</div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {(e.lienExterne || e.source) && (
              <div className="bg-surface-container-low rounded-xl p-space-md shadow-lg flex flex-wrap items-center justify-between gap-space-sm">
                <span className="font-body-sm text-on-surface-variant">Source : <strong className="text-on-surface">{e.source?.nom ?? 'Non précisée'}</strong></span>
                {e.lienExterne && (
                  <a href={e.lienExterne} target="_blank" rel="noopener noreferrer" className="px-space-md py-1.5 rounded-lg bg-surface-container-high text-on-surface hover:text-tertiary font-label-md font-semibold flex items-center gap-1">
                    <span className="material-symbols-outlined text-base">open_in_new</span>Page de l'événement
                  </a>
                )}
              </div>
            )}
          </div>

          {/* ---------- Encart de reservation ---------- */}
          <aside className="xl:col-span-4">
            <div className="sticky top-28 bg-surface-container-low rounded-2xl p-space-lg shadow-xl space-y-space-md">
              <div>
                <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">Pass d'entrée</span>
                <div className={`font-headline-md text-headline-md font-black ${e.gratuit ? 'text-tertiary' : 'text-on-surface'}`}>{prixTexte(e)}</div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between font-label-md text-label-md">
                  <span className="text-on-surface-variant">{e.reservees} / {e.jauge} places réservées</span>
                  <span className={`font-bold ${rem.alerte ? 'text-primary' : 'text-tertiary'}`}>{rem.pct}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
                  <div className={`h-full rounded-full transition-all ${rem.alerte ? 'bg-gradient-to-r from-secondary to-primary-container' : 'bg-gradient-to-r from-tertiary-container to-tertiary'}`} style={{ width: `${rem.pct}%` }} />
                </div>
                <p className={`font-label-md text-label-md ${rem.alerte ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
                  {termine ? "L'événement est terminé." : rem.complet ? 'Plus aucune place disponible.' : `${rem.restantes} place${rem.restantes > 1 ? 's' : ''} encore disponible${rem.restantes > 1 ? 's' : ''}`}
                </p>
              </div>
              <button disabled={!reservable} onClick={ouvrir} className="w-full py-space-sm rounded-xl font-label-lg text-label-lg text-on-tertiary font-bold bg-gradient-to-r from-tertiary-container to-tertiary shadow-[0_0_20px_#4cd7f6] hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none">
                <span className="material-symbols-outlined text-base">qr_code_2</span>{libelleBouton}
              </button>
              <ul className="space-y-1 font-label-md text-label-md text-on-surface-variant">
                <li className="flex items-center gap-1.5"><span className="material-symbols-outlined text-sm text-tertiary">verified_user</span>Billet QR sécurisé, valable une fois</li>
                <li className="flex items-center gap-1.5"><span className="material-symbols-outlined text-sm text-tertiary">event_busy</span>Annulation gratuite avant le début</li>
                {!e.gratuit && <li className="flex items-center gap-1.5"><span className="material-symbols-outlined text-sm text-tertiary">payments</span>Paiement sur place à l'entrée</li>}
              </ul>
              {proprietaire && (
                <div className="pt-space-sm flex items-center gap-space-xs border-t border-outline-variant/30">
                  <Link to={`/evenements/${e.id}/modifier`} className="flex-1 py-2 rounded-lg bg-surface-container-high hover:bg-surface-container-highest text-on-surface font-label-md font-bold text-center flex items-center justify-center gap-1">
                    <span className="material-symbols-outlined text-base">edit</span>Modifier
                  </Link>
                  <button onClick={supprimer} aria-label="Supprimer l'événement" className="p-2 rounded-lg bg-surface-container text-on-surface-variant hover:text-error transition-colors">
                    <span className="material-symbols-outlined text-base">delete</span>
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>

      {/* ---------- Barre de reservation fixe (mobile / tablette) ---------- */}
      <div className="xl:hidden fixed bottom-0 inset-x-0 z-40 bg-surface-container-low/95 backdrop-blur-xl shadow-[0_-8px_30px_rgba(0,0,0,0.5)] rounded-t-[1.5rem] px-gutter py-space-sm flex items-center justify-between gap-space-md">
        <div className="min-w-0">
          <div className={`font-headline-sm text-title-md font-black ${e.gratuit ? 'text-tertiary' : 'text-on-surface'}`}>{prixTexte(e)}</div>
          <div className={`font-label-sm text-label-sm truncate ${rem.alerte ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
            {termine ? 'Terminé' : rem.complet ? 'Complet' : `${rem.restantes} places • ${cr.texte}`}
          </div>
        </div>
        <button disabled={!reservable} onClick={ouvrir} className="shrink-0 px-space-lg py-3 rounded-full font-label-lg text-label-lg text-on-tertiary font-bold bg-gradient-to-r from-tertiary-container to-tertiary shadow-[0_0_16px_#4cd7f6] active:scale-95 transition-all disabled:opacity-50 disabled:shadow-none">
          {termine ? 'Terminé' : rem.complet ? 'Complet' : 'Réserver'}
        </button>
      </div>

      <ReservationModal reservation={reservation} />
    </div>
  );
}
