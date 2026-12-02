// Regions de la base (lieu.region) regroupees en 4 zones d'affichage ; styles du design d'origine
const ZONES = [
  { id: 'tunis', label: 'Grand Tunis (Tunis, Ariana, Ben Arous)', regions: ['grand-tunis'], bg: 'bg-tertiary', txt: 'text-tertiary', stroke: '#4cd7f6' },
  { id: 'sahel', label: 'Sahel & Centre (Sousse, Sfax, Monastir...)', regions: ['sahel'], bg: 'bg-primary-container', txt: 'text-primary', stroke: '#f751a1' },
  { id: 'sud', label: 'Sud (Tozeur, Djerba, Gabès...)', regions: ['sud'], bg: 'bg-secondary', txt: 'text-secondary', stroke: '#d2bbff' },
  { id: 'autres', label: 'Autres Gouvernorats (Bizerte, Nabeul...)', regions: null, bg: 'bg-outline-variant', txt: 'text-on-surface-variant', stroke: '#574048' },
];

const R_DONUT = 38;
const CIRC = 2 * Math.PI * R_DONUT;

// Ventes par region : donut SVG + barres. `repartition` = [{ region, billets }] (GET /organisateur/statistiques)
export default function Ventes({ total, repartition = [] }) {
  const connues = ZONES.flatMap((z) => z.regions ?? []);
  const R = ZONES.map((z) => {
    const billets = repartition
      .filter((r) => (z.regions ? z.regions.includes(r.region) : !connues.includes(r.region)))
      .reduce((n, r) => n + r.billets, 0);
    return { ...z, billets, pct: total > 0 ? Math.round((billets / total) * 100) : 0 };
  });
  let cumul = 0;
  const segments = R.map((r) => {
    const len = (r.pct / 100) * CIRC;
    const seg = { ...r, len, offset: -cumul };
    cumul += len;
    return seg;
  });

  return (
    <div className="bg-surface-container-low rounded-xl p-space-lg shadow-lg flex flex-col justify-between">
      <div className="flex items-center justify-between pb-space-md">
        <div>
          <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">Ventes par Gouvernorats Tunisiens</h3>
          <p className="font-body-sm text-body-sm text-on-surface-variant">Données géographiques certifiées des réservations de billets</p>
        </div>
        <span className="material-symbols-outlined text-tertiary">public</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-12 gap-space-md items-center">
        <div className="md:col-span-5 flex flex-col items-center justify-center relative">
          <svg className="w-48 h-48 -rotate-90" viewBox="0 0 100 100" role="img" aria-label="Répartition des ventes par région">
            <circle cx="50" cy="50" r={R_DONUT} fill="none" stroke="#1d192c" strokeWidth="12" />
            {segments.map((s) => (
              <circle key={s.id} cx="50" cy="50" r={R_DONUT} fill="none" stroke={s.stroke} strokeWidth="12" strokeDasharray={`${s.len} ${CIRC}`} strokeDashoffset={s.offset} />
            ))}
          </svg>
          <div className="absolute flex flex-col items-center justify-center text-center">
            <span className="font-headline-sm text-title-md font-extrabold text-on-surface">{total}</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase">Billets Total</span>
          </div>
        </div>
        <div className="md:col-span-7 space-y-space-sm">
          {R.map((r) => (
            <div key={r.id} className="space-y-1">
              <div className="flex items-center justify-between text-body-sm font-body-sm gap-2">
                <span className="flex items-center gap-2 text-on-surface font-semibold"><span className={`w-3 h-3 rounded-full shrink-0 ${r.bg}`} /> {r.label}</span>
                <span className={`font-bold shrink-0 ${r.txt}`}>{r.pct}% ({r.billets})</span>
              </div>
              <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
                <div className={`${r.bg} h-full rounded-full`} style={{ width: `${r.pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
