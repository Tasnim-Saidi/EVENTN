import { useState } from 'react';
import { useToast } from '../../context/ToastContext.jsx';
import { initiales } from '../../context/AuthContext.jsx';

const FILTRES = [['tous', 'Tous'], ['attente', 'En Attente'], ['accepte', 'Acceptés']];

// Validation des candidatures benevoles (BF-19)
export default function Candidatures({ candidatures, missions, onTraiter, onAssigner }) {
  const toast = useToast();
  const [filtre, setFiltre] = useState('attente');
  const [role, setRole] = useState(null); // candidature en cours d'assignation

  const nb = {
    tous: candidatures.length,
    attente: candidatures.filter((c) => c.statut === 'attente').length,
    accepte: candidatures.filter((c) => c.statut === 'accepte').length,
  };
  const visibles = candidatures.filter((c) => filtre === 'tous' || c.statut === filtre);
  const libelleMission = (id) => {
    const m = missions.find((x) => x.id === id);
    return m ? `Mission ${m.lettre} : ${m.titre}` : 'Mission supprimée';
  };

  async function accepter(c) {
    try {
      await onTraiter(c.id, 'accepte');
      toast(`${c.nom} est accepté(e) : badge bénévole accordé`);
    } catch (err) {
      toast(err.message, 'erreur'); // ex. « La mission est déjà complète. »
    }
  }

  async function refuser(c) {
    try {
      await onTraiter(c.id, 'refuse');
      toast(`Candidature de ${c.nom} refusée`);
    } catch (err) {
      toast(err.message, 'erreur');
    }
  }

  async function assigner(c, m) {
    try {
      await onAssigner(c.id, m.id);
      toast(`${c.nom} assigné(e) à la mission ${m.lettre}`);
      setRole(null);
    } catch (err) {
      toast(err.message, 'erreur');
    }
  }

  return (
    <section id="candidatures" className="w-full bg-surface-container-low rounded-xl p-space-lg shadow-lg space-y-space-md">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-sm pb-space-xs">
        <div>
          <div className="flex items-center gap-space-xs">
            <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Validation des Candidatures Bénévoles</h3>
            {nb.attente > 0 && <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary font-label-sm text-label-sm font-bold">{nb.attente} en attente</span>}
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">Examinez le profil des étudiants, affectez les rôles logistiques et validez les accès accrédités.</p>
        </div>
        <div className="flex items-center gap-space-xs">
          {FILTRES.map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFiltre(id)}
              className={`px-3 py-1.5 rounded-lg font-label-sm text-label-sm transition-colors ${filtre === id ? 'bg-tertiary-container text-on-tertiary font-bold shadow-[0_0_10px_rgba(14,165,233,0.3)]' : 'bg-surface-container text-on-surface hover:bg-surface-container-high'}`}
            >
              {label} ({nb[id]})
            </button>
          ))}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <table className="w-full text-left font-body-sm text-body-sm">
          <thead>
            <tr className="text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider bg-surface-container-lowest/60">
              <th className="p-space-sm rounded-l-lg">Candidat &amp; Établissement</th>
              <th className="p-space-sm">Compétences &amp; Langues</th>
              <th className="p-space-sm">Mission Souhaitée</th>
              <th className="p-space-sm">Disponibilité</th>
              <th className="p-space-sm text-right rounded-r-lg">Actions de Gestion</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container-high/30">
            {visibles.length === 0 && (
              <tr><td colSpan={5} className="p-space-lg text-center text-on-surface-variant">Aucune candidature dans cette vue.</td></tr>
            )}
            {visibles.map((c) => (
              <tr key={c.id} className={`hover:bg-surface-container/60 transition-colors ${c.statut !== 'attente' ? 'opacity-60' : ''}`}>
                <td className="p-space-sm">
                  <div className="flex items-center gap-space-sm">
                    <div className="w-9 h-9 rounded-full bg-tertiary-container text-on-tertiary font-bold flex items-center justify-center text-sm shadow-sm">{initiales(c.nom)}</div>
                    <div>
                      <span className="font-title-md text-title-md font-bold text-on-surface block">{c.nom}</span>
                      <span className="text-label-sm font-label-sm text-on-surface-variant">{c.etablissement}</span>
                    </div>
                  </div>
                </td>
                <td className="p-space-sm">
                  <div className="flex flex-wrap gap-1">
                    {c.competences.map((k, i) => (
                      <span key={k} className={`px-2 py-0.5 rounded bg-surface-container font-label-sm text-label-sm ${i === 0 ? 'text-tertiary font-bold' : 'text-on-surface-variant'}`}>{k}</span>
                    ))}
                  </div>
                </td>
                <td className="p-space-sm"><span className="font-bold text-tertiary">{libelleMission(c.mission)}</span></td>
                <td className="p-space-sm"><span className="text-on-surface">{c.dispo}</span></td>
                <td className="p-space-sm text-right">
                  {c.statut === 'attente' ? (
                    <div className="flex items-center justify-end gap-space-xs">
                      <button onClick={() => accepter(c)} className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-tertiary-container to-tertiary font-label-sm text-label-sm font-bold text-on-tertiary shadow-[0_0_10px_rgba(14,165,233,0.3)] hover:brightness-110 transition-all flex items-center gap-1">
                        <span className="material-symbols-outlined text-xs">check</span> Accepter
                      </button>
                      <button onClick={() => setRole(c)} className="px-2.5 py-1.5 rounded-lg bg-surface-container text-on-surface hover:text-tertiary font-label-sm text-label-sm transition-colors">Assigner Rôle</button>
                      <button onClick={() => refuser(c)} aria-label={`Refuser ${c.nom}`} className="p-1.5 rounded-lg bg-surface-container text-on-surface-variant hover:text-error transition-colors">
                        <span className="material-symbols-outlined text-sm">close</span>
                      </button>
                    </div>
                  ) : c.statut === 'accepte' ? (
                    <span className="text-tertiary font-label-sm text-label-sm font-bold flex items-center justify-end gap-1"><span className="material-symbols-outlined text-xs">check_circle</span> Acceptée</span>
                  ) : (
                    <span className="text-error font-label-sm text-label-sm font-bold">Refusée</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {role && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center p-space-md bg-surface-container-lowest/80 backdrop-blur-md" onClick={() => setRole(null)}>
          <div role="dialog" aria-modal="true" className="w-full max-w-md bg-surface-container-low rounded-xl p-space-lg shadow-2xl space-y-space-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Assigner un pôle à {role.nom}</h3>
            <div className="space-y-space-xs">
              {missions.map((m) => (
                <button
                  key={m.id}
                  onClick={() => assigner(role, m)}
                  className={`w-full text-left p-space-sm rounded-lg font-body-sm transition-colors ${role.mission === m.id ? 'bg-tertiary-container/30 text-tertiary font-bold' : 'bg-surface-container text-on-surface hover:bg-surface-container-high'}`}
                >
                  Mission {m.lettre} : {m.titre}
                </button>
              ))}
            </div>
            <div className="flex justify-end"><button onClick={() => setRole(null)} className="px-space-md py-2 rounded-lg bg-surface-container text-on-surface font-label-md font-semibold">Fermer</button></div>
          </div>
        </div>
      )}
    </section>
  );
}
