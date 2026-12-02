// Liste des missions de l'organisateur (places, candidats) + publication d'une nouvelle mission
export default function VolunteerHub({ missions, onNouvelleMission, onAssigner, onRoster, onModifier, onSupprimer }) {
  return (
    <div className="flex flex-col space-y-space-md">
      <div className="bg-surface-container-low rounded-xl p-space-lg shadow-lg space-y-space-md">
        <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-xs">
          <div>
            <h3 className="font-title-md text-title-md font-bold text-on-surface">Vos missions ({missions.length})</h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant">Places disponibles et candidats pour chaque mission de vos événements.</p>
          </div>
          <button onClick={onNouvelleMission} className="shrink-0 px-space-md py-2 rounded-xl bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary font-label-md text-label-md font-bold shadow-[0_0_14px_rgba(14,165,233,0.35)] hover:brightness-110 transition-all flex items-center gap-1.5">
            <span className="material-symbols-outlined text-base">add</span>Publier une mission
          </button>
        </div>
        <div className="space-y-space-sm">
          {missions.length === 0 && <p className="text-on-surface-variant font-body-md py-space-md text-center">Aucune mission pour le moment. Publiez-en une pour recruter des bénévoles sur vos événements.</p>}
          {missions.map((m) => {
            const restantes = m.quota - m.inscrits;
            return (
              <div key={m.id} className="bg-surface-container p-space-md rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-space-md hover:bg-surface-container-high transition-colors">
                <div className="flex items-center gap-space-md">
                  <div className={`w-12 h-12 rounded-xl ${m.teinte} text-tertiary flex items-center justify-center`}>
                    <span className="material-symbols-outlined text-2xl">{m.icone}</span>
                  </div>
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-space-xs">
                      <span className="font-title-md text-title-md font-bold text-on-surface">Mission {m.lettre} : {m.titre}</span>
                      <span className="px-2 py-0.5 rounded-full bg-tertiary-container/30 text-tertiary font-label-sm text-label-sm font-bold flex items-center gap-1">
                        {restantes <= 0 ? 'Complet' : `${restantes} place${restantes > 1 ? 's' : ''} libre${restantes > 1 ? 's' : ''}`}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-space-md text-body-sm font-body-sm text-on-surface-variant">
                      <span><strong className="text-on-surface">{m.inscrits} / {m.quota}</strong> bénévoles</span>{m.enAttente > 0 && <><span>•</span><span className="text-primary font-bold">{m.enAttente} en attente</span></>}
                      <span>•</span><span className="text-tertiary">{m.evenement}</span><span>•</span><span>{m.lieu}</span><span>•</span><span>{m.avantage}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-space-xs self-end md:self-auto">
                  {m.statut === 'FERMEE' && <span className="px-2 py-0.5 rounded-full bg-error-container/40 text-error font-label-sm text-label-sm font-bold">Fermée</span>}
                  {onModifier && (
                    <button onClick={() => onModifier(m)} aria-label={`Modifier la mission ${m.lettre}`} title="Modifier" className="p-1.5 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-tertiary transition-colors">
                      <span className="material-symbols-outlined text-sm">edit</span>
                    </button>
                  )}
                  {onSupprimer && (
                    <button onClick={() => onSupprimer(m)} aria-label={`Supprimer la mission ${m.lettre}`} title="Supprimer" className="p-1.5 rounded-lg bg-surface-container-high text-on-surface-variant hover:text-error transition-colors">
                      <span className="material-symbols-outlined text-sm">delete</span>
                    </button>
                  )}
                  {restantes <= 0 ? (
                    <button onClick={() => onRoster(m)} className="px-3 py-1.5 rounded-lg bg-surface-container-high text-on-surface hover:text-tertiary font-label-md text-label-md font-semibold whitespace-nowrap transition-colors flex items-center gap-1">
                      <span className="material-symbols-outlined text-sm">groups</span> Voir l'équipe
                    </button>
                  ) : (
                    <button onClick={() => onAssigner(m)} className="px-3 py-1.5 rounded-lg bg-tertiary-container text-on-tertiary font-label-md text-label-md font-semibold whitespace-nowrap transition-all hover:brightness-110 flex items-center gap-1 shadow-[0_0_10px_rgba(14,165,233,0.3)]">
                      <span className="material-symbols-outlined text-sm">person_search</span> Voir les candidats
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
