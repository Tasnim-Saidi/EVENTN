import { useCallback, useEffect, useState } from 'react';

// Charge une ressource asynchrone : { donnees, chargement, erreur, recharger }.
// `fn` doit etre stable (module-level ou useCallback). Ne montre jamais de donnees factices en cas d'echec.
export function useAsync(fn, initial = null) {
  const [etat, setEtat] = useState({ donnees: initial, chargement: true, erreur: null });

  const recharger = useCallback(async () => {
    setEtat((e) => ({ ...e, chargement: true, erreur: null }));
    try {
      setEtat({ donnees: await fn(), chargement: false, erreur: null });
    } catch (err) {
      setEtat({ donnees: initial, chargement: false, erreur: err.message });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fn]);

  useEffect(() => { recharger(); }, [recharger]);
  return { ...etat, recharger };
}
