import { useState } from 'react';
import { useVolontariat } from '../../components/dashboard/useVolontariat.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useConfirm } from '../../context/ConfirmContext.jsx';
import { volontariat } from '../../services/volontariat.js';
import VolunteerHub from '../../components/dashboard/VolunteerHub.jsx';
import Candidatures from '../../components/dashboard/Candidatures.jsx';
import MissionModal from '../../components/dashboard/MissionModal.jsx';
import { Chargement, Erreur } from '../../components/common/Etat.jsx';

export default function GestionBenevoles() {
  const vol = useVolontariat();
  const toast = useToast();
  const confirmer = useConfirm();
  const [modal, setModal] = useState(false);
  const [missionEditee, setMissionEditee] = useState(null);

  async function supprimerMission(m) {
    if (!(await confirmer({ titre: `Supprimer la mission ${m.lettre} ?`, message: `« ${m.titre} » et toutes ses candidatures seront supprimées.`, bouton: 'Supprimer', danger: true }))) return;
    try {
      await volontariat.supprimerMission(m.id);
      toast('Mission supprimée');
      vol.recharger();
    } catch (err) {
      toast(err.message, 'erreur');
    }
  }

  return (
    <div className="w-full px-gutter py-space-md space-y-space-lg">
      <div>
        <h1 className="font-headline-md text-headline-md font-bold text-on-surface">Bénévoles</h1>
        <p className="font-body-md text-on-surface-variant">Vos missions, et les candidatures à accepter ou refuser.</p>
      </div>
      {vol.chargement ? <Chargement /> : vol.erreur ? <Erreur message={vol.erreur} onRetry={vol.recharger} /> : (
        <>
          <VolunteerHub
            missions={vol.missions}
            onNouvelleMission={() => setModal(true)}
            onAssigner={() => document.getElementById('candidatures')?.scrollIntoView({ behavior: 'smooth' })}
            onRoster={(m) => toast(`Mission ${m.lettre} : ${m.inscrits} bénévole${m.inscrits > 1 ? 's' : ''} accrédité${m.inscrits > 1 ? 's' : ''}`)}
            onModifier={setMissionEditee}
            onSupprimer={supprimerMission}
          />
          <Candidatures candidatures={vol.candidatures} missions={vol.missions} onTraiter={vol.traiter} onAssigner={vol.assigner} />
        </>
      )}
      {modal && <MissionModal onClose={() => setModal(false)} onCreated={vol.recharger} />}
      {missionEditee && <MissionModal mission={missionEditee} onClose={() => setMissionEditee(null)} onCreated={vol.recharger} />}
    </div>
  );
}
