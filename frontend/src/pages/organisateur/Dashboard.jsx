import { useMemo, useState } from 'react';
import { useEvenements } from '../../hooks/useEvenements.js';
import { useAsync } from '../../hooks/useAsync.js';
import { statsOrganisateur } from '../../services/stats.js';
import OrgBanner from '../../components/dashboard/OrgBanner.jsx';
import AFaire from '../../components/dashboard/AFaire.jsx';
import Kpis from '../../components/dashboard/Kpis.jsx';
import Ventes from '../../components/dashboard/Ventes.jsx';
import EvenementPhare from '../../components/dashboard/EvenementPhare.jsx';
import EvenementsTable from '../../components/dashboard/EvenementsTable.jsx';
import EventModal from '../../components/dashboard/EventModal.jsx';
import MissionModal from '../../components/dashboard/MissionModal.jsx';
import { Chargement, Erreur } from '../../components/common/Etat.jsx';

// Tableau de bord de l'organisateur, en 4 temps : actions rapides -> à faire -> chiffres -> événements.
// Le detail des scans et des benevoles vit sur leurs pages dediees (barre laterale), on n'y duplique rien.
// Statistiques calculees par MySQL, limitees aux evenements de l'organisateur connecte.
export default function Dashboard() {
  const ev = useEvenements({ mine: true });
  const stats = useAsync(statsOrganisateur);
  const [modal, setModal] = useState(false);
  const [modalMission, setModalMission] = useState(false);

  // prochain evenement publie (sinon le plus recent)
  const prochain = useMemo(
    () => [...ev.evenements].filter((e) => e.publie && (e.fin ?? e.debut).getTime() >= Date.now()).sort((a, b) => a.debut - b.debut)[0] ?? null,
    [ev.evenements],
  );
  const rafraichirTout = () => { ev.recharger(); stats.recharger(); };
  const versEvenements = () => document.getElementById('evenements-gestion')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (!stats.donnees) {
    return (
      <div className="w-full max-w-[1600px] mx-auto px-gutter py-space-md">
        {stats.erreur ? <Erreur message={stats.erreur} onRetry={stats.recharger} /> : <Chargement texte="Chargement du tableau de bord…" />}
      </div>
    );
  }
  const S = stats.donnees;

  return (
    <div className="flex flex-col w-full max-w-[1600px] mx-auto px-gutter py-space-md space-y-space-lg">
      <OrgBanner onCreer={() => setModal(true)} onMission={() => setModalMission(true)} />
      <AFaire stats={S} prochain={prochain} onPaiements={versEvenements} />
      <Kpis stats={S} scannes={S.scans} jauge={S.billetsVendus} benevoles={S.benevoles.acceptes} poles={S.benevoles.missions} />
      <EvenementsTable {...ev} />
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg">
        <div className="xl:col-span-7"><Ventes total={S.billetsVendus} repartition={S.repartition} /></div>
        <div className="xl:col-span-5"><EvenementPhare evenement={prochain ?? ev.evenements[0]} /></div>
      </section>

      {modal && <EventModal onClose={() => setModal(false)} onCreated={rafraichirTout} />}
      {modalMission && <MissionModal onClose={() => setModalMission(false)} onCreated={rafraichirTout} />}
    </div>
  );
}
