import { useCallback, useEffect } from 'react';
import { majPaiement, reservationsEvenement } from '../../services/billets.js';
import { useAsync } from '../../hooks/useAsync.js';
import { useToast } from '../../context/ToastContext.jsx';
import { Chargement, Erreur, Vide } from '../common/Etat.jsx';

const fmt = (iso) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(iso));
const BILLET = { VALIDE: ['Valide', 'text-tertiary'], SCANNE: ['Scanné', 'text-secondary'], ANNULE: ['Annulé', 'text-error'] };
const PAIEMENT = { GRATUIT: 'Gratuit', EN_ATTENTE: 'À régler', PAYE: 'Payé' };

// Reservations d'un evenement (GET /evenements/{id}/reservations) + encaissement (PATCH /reservations/{id}/paiement)
export default function ReservationsModal({ evenement, onClose, onChange }) {
  const toast = useToast();
  const charger = useCallback(() => reservationsEvenement(evenement.id), [evenement.id]);
  const { donnees: liste, chargement, erreur, recharger } = useAsync(charger, []);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function encaisser(r, statut) {
    try {
      await majPaiement(r.id, statut);
      toast(statut === 'PAYE' ? `Paiement de ${r.utilisateurNom} enregistré` : 'Paiement remis en attente');
      await recharger();
      onChange?.();
    } catch (err) {
      toast(err.message, 'erreur');
    }
  }

  const confirmees = liste.filter((r) => r.statut === 'CONFIRMEE');
  const places = confirmees.reduce((n, r) => n + r.quantite, 0);
  const total = confirmees.reduce((n, r) => n + r.montantTotal, 0);

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-space-md bg-surface-container-lowest/80 backdrop-blur-md overflow-y-auto" onClick={onClose}>
      <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="w-full max-w-4xl bg-surface-container-low rounded-xl p-space-lg shadow-2xl space-y-space-md my-auto">
        <div className="flex items-start justify-between gap-space-sm">
          <div>
            <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Réservations : {evenement.titre}</h3>
            <p className="font-body-sm text-on-surface-variant">{places} place{places > 1 ? 's' : ''} réservée{places > 1 ? 's' : ''} sur {evenement.jauge} • {total.toFixed(3)} TND • {confirmees.length} réservation{confirmees.length > 1 ? 's' : ''} confirmée{confirmees.length > 1 ? 's' : ''}</p>
          </div>
          <button onClick={onClose} aria-label="Fermer" className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"><span className="material-symbols-outlined">close</span></button>
        </div>

        {chargement && liste.length === 0 ? <Chargement /> : erreur ? <Erreur message={erreur} onRetry={recharger} /> : liste.length === 0 ? (
          <Vide icone="confirmation_number" titre="Aucune réservation" texte="Les réservations apparaîtront ici dès qu'un participant aura réservé." />
        ) : (
          <div className="w-full overflow-x-auto max-h-[60vh] overflow-y-auto">
            <table className="w-full text-left font-body-sm text-body-sm">
              <thead>
                <tr className="text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider bg-surface-container-lowest/60">
                  <th className="p-space-sm">Titulaire</th><th className="p-space-sm">Billet</th><th className="p-space-sm">Places</th>
                  <th className="p-space-sm">Montant</th><th className="p-space-sm">Réservé le</th><th className="p-space-sm text-right">Paiement</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container-high/30">
                {liste.map((r) => {
                  const annulee = r.statut !== 'CONFIRMEE';
                  const b = annulee ? BILLET.ANNULE : BILLET[r.billet?.statut] ?? BILLET.VALIDE;
                  return (
                    <tr key={r.id} className={`hover:bg-surface-container/60 ${annulee ? 'opacity-60' : ''}`}>
                      <td className="p-space-sm"><div className="font-bold text-on-surface">{r.utilisateurNom}</div><div className="text-on-surface-variant">{r.utilisateurEmail}</div></td>
                      <td className="p-space-sm"><div className="font-mono text-on-surface">{r.billet?.code}</div><div className={`font-label-sm font-bold ${b[1]}`}>{b[0]}</div></td>
                      <td className="p-space-sm text-on-surface">{r.quantite}</td>
                      <td className="p-space-sm text-on-surface whitespace-nowrap">{r.montantTotal > 0 ? `${r.montantTotal.toFixed(3)} TND` : 'Gratuit'}</td>
                      <td className="p-space-sm text-on-surface-variant whitespace-nowrap">{fmt(r.createdAt)}</td>
                      <td className="p-space-sm text-right whitespace-nowrap">
                        {annulee || r.statutPaiement === 'GRATUIT' ? (
                          <span className="text-on-surface-variant">{annulee ? 'Annulée' : PAIEMENT.GRATUIT}</span>
                        ) : r.statutPaiement === 'PAYE' ? (
                          <button onClick={() => encaisser(r, 'EN_ATTENTE')} title="Annuler l'encaissement" className="px-space-sm py-1 rounded-lg bg-surface-container text-tertiary font-label-sm font-bold hover:text-on-surface">✓ Payé</button>
                        ) : (
                          <button onClick={() => encaisser(r, 'PAYE')} className="px-space-sm py-1 rounded-lg bg-tertiary-container text-on-tertiary font-label-sm font-bold hover:brightness-110">Marquer payé</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
