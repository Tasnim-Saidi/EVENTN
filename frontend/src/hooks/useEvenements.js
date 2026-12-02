import { useCallback, useEffect, useState } from 'react';
import { listerEvenements, listerMesEvenements } from '../services/evenements.js';

// Charge GET /evenements (catalogue public) ou GET /organisateur/evenements ({ mine: true }).
// Aucune donnee de demonstration : en cas d'echec, `erreur` est renseigne et la page affiche un etat d'erreur.
export function useEvenements({ mine = false, params } = {}) {
  const [etat, setEtat] = useState({ evenements: [], chargement: true, erreur: null });
  const cle = JSON.stringify(params ?? {});

  const recharger = useCallback(async () => {
    setEtat((e) => ({ ...e, chargement: true, erreur: null }));
    try {
      const { evenements } = await (mine ? listerMesEvenements : listerEvenements)(JSON.parse(cle));
      setEtat({ evenements, chargement: false, erreur: null });
    } catch (err) {
      setEtat({ evenements: [], chargement: false, erreur: err.message });
    }
  }, [mine, cle]);

  useEffect(() => { recharger(); }, [recharger]);
  return { ...etat, recharger };
}
