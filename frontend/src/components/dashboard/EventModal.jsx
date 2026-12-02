import { useEffect } from 'react';
import EventForm from '../common/EventForm.jsx';

export default function EventModal({ onClose, onCreated }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-space-md bg-surface-container-lowest/80 backdrop-blur-md overflow-y-auto" onClick={onClose}>
      <div role="dialog" aria-modal="true" className="w-full max-w-2xl bg-surface-container-low rounded-xl p-space-lg shadow-2xl space-y-space-md my-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between pb-space-xs">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center font-bold"><span className="material-symbols-outlined text-base">add</span></div>
            <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Créer un Nouvel Événement Certifié</h3>
          </div>
          <button onClick={onClose} aria-label="Fermer" className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"><span className="material-symbols-outlined">close</span></button>
        </div>
        <EventForm onDone={(e) => { onCreated(e); onClose(); }} onCancel={onClose} />
      </div>
    </div>
  );
}
