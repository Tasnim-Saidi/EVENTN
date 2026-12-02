import { useEffect, useState } from 'react';

const nf = (n) => Number(n).toLocaleString('fr-FR');

// Compte de 0 jusqu'a la valeur finale
function useCompteur(cible, duree = 1200) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const fin = Number(cible) || 0;
    let raf;
    const debut = performance.now();
    const tick = (t) => {
      const k = Math.min(1, (t - debut) / duree);
      setV(Math.round(fin * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [cible, duree]);
  return v;
}

function Stat({ valeur, label, icone, couleur }) {
  const v = useCompteur(valeur);
  return (
    <div className="bg-surface-container-low/80 backdrop-blur-md p-space-md rounded-3xl flex items-center gap-space-md group hover:bg-surface-container card-lift">
      <div className={`w-14 h-14 rounded-full ${couleur} flex items-center justify-center group-hover:scale-110 group-hover:rotate-6 transition-transform`}>
        <span className="material-symbols-outlined text-2xl">{icone}</span>
      </div>
      <div>
        <div className="font-headline-md text-headline-md font-bold text-on-surface tabular-nums">{nf(v)}</div>
        <div className="font-label-md text-label-md text-on-surface-variant">{label}</div>
      </div>
    </div>
  );
}

// `stats` = { villes, evenements, ajoutes, billets, benevoles } (voir services/accueil.js)
export default function StatsSection({ stats }) {
  return (
    <section className="page py-space-lg">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-space-md">
        <Stat valeur={stats.villes} label="Villes" icone="public" couleur="bg-tertiary-container/30 text-tertiary" />
        <Stat valeur={stats.evenements} label="Événements" icone="event_available" couleur="bg-secondary-container/40 text-secondary" />
        <Stat valeur={stats.billets} label="Billets réservés" icone="qr_code_scanner" couleur="bg-primary-container/30 text-primary" />
        <Stat valeur={stats.benevoles} label="Bénévoles" icone="volunteer_activism" couleur="bg-surface-bright text-tertiary" />
      </div>
    </section>
  );
}
