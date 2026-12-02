import { useCallback, useEffect, useState } from 'react';
import { volontariat } from '../../services/volontariat.js';

// Missions + candidatures des evenements de l'organisateur (API). Les actions relancent la lecture :
// les compteurs (inscrits / places restantes) viennent toujours de la base.
export function useVolontariat() {
  const [etat, setEtat] = useState({ missions: [], candidatures: [], chargement: true, erreur: null });

  const recharger = useCallback(async () => {
    try {
      const [missions, candidatures] = await Promise.all([volontariat.missions(), volontariat.candidaturesRecues()]);
      setEtat({ missions, candidatures, chargement: false, erreur: null });
    } catch (err) {
      setEtat((e) => ({ ...e, chargement: false, erreur: err.message }));
    }
  }, []);

  useEffect(() => { recharger(); }, [recharger]);

  // Les erreurs metier (mission complete...) sont propagees : l'appelant les affiche
  const traiter = useCallback(async (id, statut) => { await volontariat.traiter(id, statut); await recharger(); }, [recharger]);
  const assigner = useCallback(async (id, missionId) => { await volontariat.assignerMission(id, missionId); await recharger(); }, [recharger]);

  return { ...etat, recharger, traiter, assigner };
}
