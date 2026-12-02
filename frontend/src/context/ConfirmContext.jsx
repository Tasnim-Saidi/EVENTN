import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

// Boite de confirmation aux couleurs du site (remplace window.confirm).
// const confirmer = useConfirm();  if (await confirmer({ titre, message, bouton: 'Supprimer', danger: true })) { ... }
const ConfirmContext = createContext(() => Promise.resolve(false));

export function ConfirmProvider({ children }) {
  const [demande, setDemande] = useState(null);
  const resoudre = useRef(null);
  const boutonOk = useRef(null);

  const confirmer = useCallback((options) => new Promise((resolve) => {
    resoudre.current = resolve;
    setDemande({ titre: 'Confirmer', bouton: 'Confirmer', danger: false, ...options });
  }), []);

  const fermer = useCallback((valeur) => {
    resoudre.current?.(valeur);
    resoudre.current = null;
    setDemande(null);
  }, []);

  useEffect(() => {
    if (!demande) return undefined;
    boutonOk.current?.focus();
    const onKey = (e) => e.key === 'Escape' && fermer(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [demande, fermer]);

  return (
    <ConfirmContext.Provider value={confirmer}>
      {children}
      {demande && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-space-md bg-black/70 backdrop-blur-md" onClick={() => fermer(false)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-titre" onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-surface-container-low rounded-2xl p-space-lg shadow-[0_20px_50px_rgba(0,0,0,0.8)] space-y-space-md animate-fade-up">
            <div className="flex items-start gap-space-sm">
              <span className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center ${demande.danger ? 'bg-error-container/40 text-error' : 'bg-tertiary-container/30 text-tertiary'}`}>
                <span className="material-symbols-outlined">{demande.danger ? 'warning' : 'help'}</span>
              </span>
              <div className="space-y-1">
                <h3 id="confirm-titre" className="font-headline-sm text-title-md font-bold text-on-surface">{demande.titre}</h3>
                {demande.message && <p className="font-body-sm text-body-sm text-on-surface-variant">{demande.message}</p>}
              </div>
            </div>
            <div className="flex justify-end gap-space-sm">
              <button onClick={() => fermer(false)} className="px-space-md py-2 rounded-lg bg-surface-container text-on-surface font-label-md font-semibold hover:bg-surface-container-high">Annuler</button>
              <button
                ref={boutonOk}
                onClick={() => fermer(true)}
                className={`px-space-md py-2 rounded-lg font-label-md font-bold hover:brightness-110 ${demande.danger ? 'bg-error text-on-error' : 'bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary'}`}
              >
                {demande.bouton}
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmContext);
