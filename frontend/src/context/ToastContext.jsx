import { createContext, useCallback, useContext, useRef, useState } from 'react';

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const minuteur = useRef(null);

  const afficher = useCallback((message, type = 'ok') => {
    clearTimeout(minuteur.current);
    setToast({ message, type });
    minuteur.current = setTimeout(() => setToast(null), 3500);
  }, []);

  return (
    <ToastContext.Provider value={afficher}>
      {children}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-6 right-6 z-[60] px-space-md py-space-sm rounded-xl shadow-2xl flex items-center gap-space-sm ${
            toast.type === 'erreur' ? 'bg-error-container text-on-error-container' : 'bg-secondary-container text-on-surface'
          }`}
        >
          <span className={`material-symbols-outlined text-xl ${toast.type === 'erreur' ? 'text-error' : 'text-primary'}`}>
            {toast.type === 'erreur' ? 'error' : 'verified'}
          </span>
          <span className="font-label-md text-label-md font-bold">{toast.message}</span>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
