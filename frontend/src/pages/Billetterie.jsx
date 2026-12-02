import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useConfirm } from '../context/ConfirmContext.jsx';
import { billets } from '../services/billets.js';
import { useAsync } from '../hooks/useAsync.js';
import { compteARebours, TON_BADGE } from '../services/partage.js';
import { Chargement, Erreur, Vide } from '../components/common/Etat.jsx';

const fmt = (iso) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full', timeStyle: 'short' }).format(new Date(iso));
const STATUTS = {
  scanne: { label: 'Utilisé', classe: 'bg-surface-container-highest text-on-surface-variant' },
  annule: { label: 'Annulé', classe: 'bg-error-container/40 text-error' },
};
const listerBillets = () => billets.lister();

export default function Billetterie() {
  const { utilisateur } = useAuth();
  const toast = useToast();
  const confirmer = useConfirm();
  const { donnees: liste, chargement, erreur, recharger } = useAsync(listerBillets, []);
  const [actifId, setActifId] = useState(null);
  const panneauQr = useRef(null);
  // Billets valides et a venir d'abord (les plus proches en tete), puis l'historique (passes, utilises, annules)
  const { aVenir, historique } = useMemo(() => {
    const maintenant = Date.now();
    const enCours = (b) => b.statut === 'valide' && new Date(b.debut).getTime() + 6 * 3600000 > maintenant;
    return {
      aVenir: liste.filter(enCours).sort((a, b) => new Date(a.debut) - new Date(b.debut)),
      historique: liste.filter((b) => !enCours(b)),
    };
  }, [liste]);
  const actif = useMemo(() => liste.find((b) => b.id === actifId) ?? aVenir[0] ?? liste[0], [liste, actifId, aVenir]);

  // Sur petit ecran le QR est sous la liste : on y fait defiler apres un choix
  function choisir(id) {
    setActifId(id);
    if (window.innerWidth < 1280) setTimeout(() => panneauQr.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  }

  const ligne = (b) => {
    const cr = compteARebours(new Date(b.debut));
    return (
      <button
        key={b.id}
        onClick={() => choisir(b.id)}
        className={`w-full text-left p-space-md rounded-xl flex items-center justify-between gap-space-md transition-all ${actif?.id === b.id ? 'bg-surface-container-high ring-1 ring-tertiary shadow-[0_0_16px_rgba(76,215,246,0.2)]' : 'bg-surface-container-low hover:bg-surface-container'} ${b.statut === 'annule' ? 'opacity-60' : ''}`}
      >
        <div className="min-w-0">
          <div className="font-title-md text-title-md font-bold text-on-surface truncate">{b.titre}</div>
          <div className="font-body-sm text-body-sm text-on-surface-variant capitalize">{fmt(b.debut)}</div>
          <div className="font-body-sm text-body-sm text-on-surface-variant">{b.lieu}</div>
        </div>
        <div className="text-right shrink-0 flex flex-col items-end gap-1">
          {b.statut === 'valide' && <span className={`font-label-sm text-label-sm px-space-xs py-0.5 rounded-full font-bold ${TON_BADGE[cr.ton]}`}>{cr.texte}</span>}
          <div className="font-label-sm text-label-sm px-space-xs py-0.5 rounded bg-tertiary/20 text-tertiary font-bold uppercase">{b.quantite} pass</div>
          {STATUTS[b.statut] && <div className={`font-label-sm text-label-sm px-space-xs py-0.5 rounded font-bold uppercase ${STATUTS[b.statut].classe}`}>{STATUTS[b.statut].label}</div>}
          <div className="font-mono text-label-sm text-on-surface-variant">{b.code}</div>
        </div>
      </button>
    );
  };

  async function annuler(b) {
    if (!(await confirmer({ titre: 'Annuler cette réservation ?', message: `Vos ${b.quantite} place${b.quantite > 1 ? 's' : ''} pour « ${b.titre} » seront libérées et le billet QR ne sera plus valable.`, bouton: 'Annuler la réservation', danger: true }))) return;
    try {
      await billets.annuler(b.id);
      setActifId(null);
      await recharger();
      toast('Réservation annulée');
    } catch (err) {
      toast(err.message, 'erreur');
    }
  }

  return (
    <div className="page py-space-lg space-y-space-lg">
      <div>
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface">Billetterie &amp; QR</h1>
        <p className="font-body-md text-on-surface-variant">Présentez le QR code de votre pass aux tourniquets. Un billet ne peut être scanné qu'une seule fois.</p>
      </div>

      {chargement && liste.length === 0 ? (
        <Chargement texte="Chargement de vos billets…" />
      ) : erreur ? (
        <div className="bg-surface-container-low rounded-xl"><Erreur message={erreur} onRetry={recharger} /></div>
      ) : liste.length === 0 ? (
        <div className="bg-surface-container-low rounded-xl">
          <Vide icone="confirmation_number" titre="Aucun billet pour le moment" texte="Réservez un événement pour obtenir votre pass QR.">
            <Link to="/decouvrir" className="px-space-md py-2 rounded-lg bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary font-label-md font-bold">Découvrir les événements</Link>
          </Vide>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg">
          <div className="xl:col-span-7 space-y-space-sm">
            <h2 className="font-title-md text-title-md font-bold text-on-surface flex items-center gap-1">
              <span className="material-symbols-outlined text-tertiary">event_upcoming</span>À venir ({aVenir.length})
            </h2>
            {aVenir.length === 0
              ? <p className="font-body-sm text-on-surface-variant px-space-xs">Aucun billet à venir. <Link to="/decouvrir" className="text-tertiary hover:underline">Trouver un événement</Link></p>
              : aVenir.map(ligne)}
            {historique.length > 0 && (
              <>
                <h2 className="pt-space-md font-title-md text-title-md font-bold text-on-surface-variant flex items-center gap-1">
                  <span className="material-symbols-outlined">history</span>Passés, utilisés ou annulés ({historique.length})
                </h2>
                {historique.map(ligne)}
              </>
            )}
          </div>

          {actif && (
            <aside ref={panneauQr} className="xl:col-span-5 scroll-mt-24">
              <div className="sticky top-28 bg-surface-container-low rounded-2xl p-space-lg shadow-xl space-y-space-md text-center">
                <p className="font-label-sm text-label-sm text-tertiary uppercase tracking-widest font-bold">Pass d'entrée • {actif.quantite} place{actif.quantite > 1 ? 's' : ''}</p>
                <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">{actif.titre}</h2>
                <div className={`inline-block p-space-md bg-white rounded-2xl shadow-[0_0_30px_rgba(76,215,246,0.35)] ${actif.statut !== 'valide' ? 'opacity-40' : ''}`}>
                  {/* contenu signe par le serveur (HMAC) : la validation a l'entree se fait cote Java */}
                  <QRCodeSVG value={actif.qr} size={208} level="M" />
                </div>
                <div className="font-mono text-body-md text-on-surface tracking-widest">{actif.code}</div>
                {actif.statut === 'scanne' && <p className="font-body-sm text-on-surface-variant">Ce billet a déjà été scanné{actif.scanneLe ? ` le ${fmt(actif.scanneLe)}` : ''}.</p>}
                {actif.statut === 'annule' && <p className="font-body-sm text-error">Réservation annulée : ce billet n'est plus valable.</p>}
                <p className="font-body-sm text-body-sm text-on-surface-variant">Titulaire : <strong className="text-on-surface">{utilisateur.nom}</strong></p>
                {actif.montantTotal > 0 && (
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Montant : <strong className="text-on-surface">{actif.montantTotal.toFixed(3)} TND</strong>
                    {' '}• {actif.paiement === 'PAYE' ? 'payé' : 'à régler sur place'}
                  </p>
                )}
                <div className="flex items-center justify-center gap-space-sm pt-space-xs">
                  <button onClick={() => window.print()} className="px-space-md py-2 rounded-lg bg-surface-container-high text-on-surface font-label-md hover:bg-surface-container-highest flex items-center gap-1">
                    <span className="material-symbols-outlined text-base">print</span>Imprimer
                  </button>
                  {actif.statut === 'valide' && (
                    <button onClick={() => annuler(actif)} className="px-space-md py-2 rounded-lg bg-surface-container text-error font-label-md hover:bg-error-container/30 flex items-center gap-1">
                      <span className="material-symbols-outlined text-base">cancel</span>Annuler
                    </button>
                  )}
                </div>
              </div>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
