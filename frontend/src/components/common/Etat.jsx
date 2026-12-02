// Etats de chargement / vide / erreur communs
export function Chargement({ texte = 'Chargement…' }) {
  return (
    <div className="flex items-center justify-center gap-space-sm py-space-xl text-on-surface-variant font-body-md">
      <span className="material-symbols-outlined animate-spin text-tertiary">progress_activity</span>
      {texte}
    </div>
  );
}

// Squelettes de cartes pendant le chargement (meme gabarit que EventCard : la page ne « saute » pas)
export function CartesSquelette({ nombre = 6 }) {
  return (
    <div className="grid gap-space-md grid-cols-[repeat(auto-fill,minmax(min(100%,21rem),1fr))]" aria-busy="true" aria-label="Chargement des événements">
      {Array.from({ length: nombre }, (_, i) => (
        <div key={i} className="flex flex-col bg-surface-container-low rounded-3xl overflow-hidden shadow-lg animate-pulse">
          <div className="h-56 bg-surface-container-high" />
          <div className="p-space-md space-y-space-sm">
            <div className="h-3 w-1/3 rounded-full bg-surface-container-high" />
            <div className="h-5 w-4/5 rounded-full bg-surface-container-highest" />
            <div className="h-3 w-full rounded-full bg-surface-container-high" />
            <div className="h-3 w-2/3 rounded-full bg-surface-container-high" />
            <div className="h-2 w-full rounded-full bg-surface-container-highest mt-space-md" />
            <div className="flex justify-between items-center pt-space-xs">
              <div className="h-6 w-20 rounded-full bg-surface-container-highest" />
              <div className="h-9 w-28 rounded-full bg-surface-container-highest" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function Vide({ icone = 'event_busy', titre, texte, children }) {
  return (
    <div className="flex flex-col items-center text-center gap-space-sm py-space-xl px-space-md">
      <span className="material-symbols-outlined text-4xl text-tertiary">{icone}</span>
      <h3 className="font-title-md text-title-md font-bold text-on-surface">{titre}</h3>
      {texte && <p className="font-body-sm text-body-sm text-on-surface-variant max-w-md">{texte}</p>}
      {children}
    </div>
  );
}

export function Erreur({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-space-sm py-space-xl text-center">
      <span className="material-symbols-outlined text-4xl text-error">error</span>
      <p className="font-body-md text-on-surface">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="px-space-md py-2 rounded-lg bg-surface-container-high text-on-surface font-label-md hover:bg-surface-container-highest">
          Réessayer
        </button>
      )}
    </div>
  );
}
