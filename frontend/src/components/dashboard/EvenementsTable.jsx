import { useState } from 'react';
import { Link } from 'react-router-dom';
import ReservationsModal from './ReservationsModal.jsx';
import { dateLongue, heure, prixTexte, publierEvenement, supprimerEvenement } from '../../services/evenements.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useConfirm } from '../../context/ConfirmContext.jsx';
import { Chargement, Erreur, Vide } from '../common/Etat.jsx';

// Gestion des evenements : liste (GET /evenements) et suppression (DELETE /evenements/{id})
export default function EvenementsTable({ evenements, chargement, erreur, recharger }) {
  const toast = useToast();
  const confirmer = useConfirm();
  const [resa, setResa] = useState(null); // evenement dont on affiche les reservations

  async function supprimer(e) {
    if (!(await confirmer({ titre: "Supprimer l'événement ?", message: `« ${e.titre} » sera définitivement supprimé.`, bouton: 'Supprimer', danger: true }))) return;
    try {
      await supprimerEvenement(e.id);
      toast('Événement supprimé');
      recharger();
    } catch (err) {
      toast(err.message, 'erreur');
    }
  }

  async function basculer(e) {
    try {
      await publierEvenement(e.id, !e.publie);
      toast(e.publie ? 'Événement dépublié' : 'Événement publié');
      recharger();
    } catch (err) {
      toast(err.message, 'erreur');
    }
  }

  return (
    <section id="evenements-gestion" className="w-full bg-surface-container-low rounded-xl p-space-lg shadow-lg space-y-space-md">
      <div className="flex items-center justify-between gap-space-sm">
        <div>
          <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Gestion des Événements</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant">Vos événements ({evenements.length})</p>
        </div>
        <Link to="/creer-un-evenement" className="px-space-md py-2 rounded-lg bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary font-label-md font-bold flex items-center gap-1 hover:brightness-110">
          <span className="material-symbols-outlined text-base">add</span>Nouveau
        </Link>
      </div>
      {chargement ? <Chargement /> : erreur ? <Erreur message={erreur} onRetry={recharger} /> : evenements.length === 0 ? (
        <Vide titre="Aucun événement publié" texte="Créez votre premier événement pour le voir apparaître ici." />
      ) : (
        <div className="w-full overflow-x-auto">
          <table className="w-full text-left font-body-sm text-body-sm">
            <thead>
              <tr className="text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider bg-surface-container-lowest/60">
                <th className="p-space-sm rounded-l-lg">Événement</th><th className="p-space-sm">Date</th><th className="p-space-sm">Lieu</th><th className="p-space-sm">Catégorie</th><th className="p-space-sm">Prix</th><th className="p-space-sm">Places</th>
                <th className="p-space-sm text-right rounded-r-lg">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container-high/30">
              {evenements.map((e) => (
                <tr key={e.id} className="hover:bg-surface-container/60 transition-colors">
                  <td className="p-space-sm font-title-md text-title-md font-bold text-on-surface">
                    <Link to={`/evenements/${e.id}`} className="hover:text-primary transition-colors">{e.titre}</Link>
                  </td>
                  <td className="p-space-sm text-on-surface capitalize whitespace-nowrap">{dateLongue(e.debut)} • {heure(e.debut)}</td>
                  <td className="p-space-sm text-on-surface-variant">{e.lieu.nom}, {e.lieu.ville}</td>
                  <td className="p-space-sm"><span className="px-2 py-0.5 rounded bg-surface-container text-tertiary font-label-sm font-bold">{e.categorie.nom}</span></td>
                  <td className="p-space-sm text-on-surface whitespace-nowrap">{prixTexte(e)}</td>
                  <td className="p-space-sm text-on-surface whitespace-nowrap">{e.reservees} / {e.jauge}{!e.publie && <span className="ml-1 text-error font-label-sm">(non publié)</span>}{e.moderation === 'REJETE' && <span className="ml-1 text-error font-label-sm">(rejeté)</span>}</td>
                  <td className="p-space-sm text-right">
                    <div className="flex items-center justify-end gap-space-xs">
                    <button onClick={() => setResa(e)} aria-label={`Réservations de ${e.titre}`} title="Réservations" className="p-1.5 rounded-lg bg-surface-container text-on-surface-variant hover:text-tertiary transition-colors inline-flex">
                      <span className="material-symbols-outlined text-base">receipt_long</span>
                    </button>
                    <button onClick={() => basculer(e)} aria-label={e.publie ? `Dépublier ${e.titre}` : `Publier ${e.titre}`} title={e.publie ? 'Dépublier' : 'Publier'} className="p-1.5 rounded-lg bg-surface-container text-on-surface-variant hover:text-tertiary transition-colors inline-flex">
                      <span className="material-symbols-outlined text-base">{e.publie ? 'visibility' : 'visibility_off'}</span>
                    </button>
                    <Link to={`/evenements/${e.id}/modifier`} aria-label={`Modifier ${e.titre}`} title="Modifier" className="p-1.5 rounded-lg bg-surface-container text-on-surface-variant hover:text-tertiary transition-colors inline-flex">
                      <span className="material-symbols-outlined text-base">edit</span>
                    </Link>
                    <button
                      title="Supprimer"
                      onClick={() => supprimer(e)}
                      aria-label={`Supprimer ${e.titre}`}
                      className="p-1.5 rounded-lg bg-surface-container text-on-surface-variant hover:text-error transition-colors"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {resa && <ReservationsModal evenement={resa} onClose={() => setResa(null)} onChange={recharger} />}
    </section>
  );
}
