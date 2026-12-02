import { Link } from 'react-router-dom';
import { compteARebours } from '../../services/partage.js';

// « À faire » : ce qui demande une action de l'organisateur, avec un lien direct pour la faire.
// Toutes les valeurs viennent de GET /organisateur/statistiques et des evenements de l'organisateur.
function Carte({ icone, couleur, valeur, libelle, detail, action, to, onClick, calme }) {
  const contenu = (
    <>
      <div className="flex items-start justify-between gap-space-sm">
        <span className={`w-11 h-11 shrink-0 rounded-xl flex items-center justify-center ${calme ? 'bg-surface-container text-on-surface-variant' : couleur}`}>
          <span className="material-symbols-outlined">{calme ? 'task_alt' : icone}</span>
        </span>
        <span className={`font-headline-md text-headline-md font-extrabold ${calme ? 'text-on-surface-variant' : 'text-on-surface'}`}>{valeur}</span>
      </div>
      <div className="space-y-0.5">
        <div className="font-title-md text-title-md font-bold text-on-surface">{libelle}</div>
        <div className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2">{detail}</div>
      </div>
      <span className={`mt-auto inline-flex items-center gap-1 font-label-md text-label-md font-bold ${calme ? 'text-on-surface-variant' : 'text-tertiary'}`}>
        {action}<span className="material-symbols-outlined text-base group-hover:translate-x-1 transition-transform">arrow_forward</span>
      </span>
    </>
  );
  const classe = 'group flex flex-col gap-space-sm p-space-md rounded-2xl bg-surface-container-low shadow-lg hover:bg-surface-container transition-colors text-left min-h-[170px]';
  return to ? <Link to={to} className={classe}>{contenu}</Link> : <button onClick={onClick} className={classe}>{contenu}</button>;
}

export default function AFaire({ stats: S, prochain, onPaiements }) {
  const attente = S.benevoles.enAttente;
  const aEncaisser = Math.max(0, S.revenu - S.revenuEncaisse);
  const cr = prochain ? compteARebours(prochain.debut, prochain.fin) : null;
  return (
    <section className="space-y-space-sm">
      <h2 className="font-headline-sm text-title-md font-bold text-on-surface flex items-center gap-1.5">
        <span className="material-symbols-outlined text-primary">checklist</span>À faire
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md">
        <Carte
          icone="person_search" couleur="bg-secondary-container/50 text-secondary" calme={attente === 0}
          valeur={attente} libelle={attente === 0 ? 'Aucune candidature à traiter' : `Candidature${attente > 1 ? 's' : ''} à traiter`}
          detail={attente === 0 ? 'Toutes les candidatures bénévoles ont reçu une réponse.' : 'Des bénévoles attendent votre réponse.'}
          action={attente === 0 ? 'Voir les bénévoles' : 'Répondre'} to="/espace-organisateur/benevoles"
        />
        <Carte
          icone="payments" couleur="bg-primary-container/30 text-primary" calme={aEncaisser === 0}
          valeur={`${Math.round(aEncaisser)} TND`} libelle={aEncaisser === 0 ? 'Tout est encaissé' : 'À encaisser sur place'}
          detail={aEncaisser === 0 ? 'Aucun paiement en attente.' : 'Marquez les paiements reçus depuis les réservations de vos événements.'}
          action="Voir les réservations" onClick={onPaiements}
        />
        <Carte
          icone="event_upcoming" couleur="bg-tertiary-container/30 text-tertiary" calme={!prochain}
          valeur={prochain ? `${prochain.reservees}/${prochain.jauge}` : '—'}
          libelle={prochain ? `Prochain : ${cr.texte}` : 'Aucun événement à venir'}
          detail={prochain ? `${prochain.titre} • places réservées` : 'Créez votre prochain événement en un clic.'}
          action={prochain ? "Voir l'événement" : 'Créer un événement'} to={prochain ? `/evenements/${prochain.id}` : '/creer-un-evenement'}
        />
        <Carte
          icone="qr_code_scanner" couleur="bg-tertiary-container/30 text-tertiary" calme={false}
          valeur={S.scans} libelle={`Entrée${S.scans > 1 ? 's' : ''} validée${S.scans > 1 ? 's' : ''}`}
          detail={S.scansRejetes > 0 ? `${S.scansRejetes} tentative${S.scansRejetes > 1 ? 's' : ''} refusée${S.scansRejetes > 1 ? 's' : ''} (doublons, codes invalides).` : 'Aucune tentative suspecte.'}
          action="Ouvrir le contrôle d'accès" to="/espace-organisateur/controle-acces"
        />
      </div>
    </section>
  );
}
