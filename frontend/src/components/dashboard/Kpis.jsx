const CARTE = 'bg-surface-container-low/90 rounded-xl p-space-md shadow-lg flex flex-col justify-between relative overflow-hidden group';
const ICONE = 'w-10 h-10 rounded-lg bg-surface-container flex items-center justify-center text-tertiary group-hover:scale-110 transition-transform';
const LABEL = 'font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-bold';
const PIED = 'mt-space-md pt-space-xs flex items-center justify-between text-on-surface-variant font-body-sm text-body-sm';
const BARRE = 'w-full bg-surface-container-highest h-1 rounded-full mt-2 overflow-hidden';

const nf = (n) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 3 });

// `stats` = GET /organisateur/statistiques ; `scannes` / `jauge` = places scannees / places vendues (useScans)
export default function Kpis({ stats: S, scannes, jauge, benevoles, poles }) {
  const pct = jauge > 0 ? Math.min(100, (scannes / jauge) * 100) : 0;
  const encaisse = S.revenu > 0 ? Math.round((S.revenuEncaisse / S.revenu) * 100) : 0;
  const postes = S.benevoles.postes;
  const couverture = postes > 0 ? Math.min(100, Math.round((benevoles / postes) * 100)) : 0;
  const remplissage = S.capaciteTotale > 0 ? Math.min(100, Math.round((S.billetsVendus / S.capaciteTotale) * 1000) / 10) : 0;
  const evolution = S.evolutionRevenuPct == null ? 'Pas de période de comparaison' : `${S.evolutionRevenuPct > 0 ? '+' : ''}${S.evolutionRevenuPct}% vs 30 j précédents`;
  return (
    <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-space-md">
      <div className={CARTE}>
        <div className="flex items-start justify-between">
          <div>
            <span className={LABEL}>Recettes</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-headline-lg text-headline-lg font-extrabold text-on-surface">{nf(S.revenu)}</span>
              <span className="font-headline-sm text-title-md font-bold text-tertiary">TND</span>
            </div>
          </div>
          <div className={ICONE}><span className="material-symbols-outlined">payments</span></div>
        </div>
        <div className={PIED}>
          <span className="flex items-center gap-1 text-tertiary font-bold"><span className="material-symbols-outlined text-xs">trending_up</span> {evolution}</span>
          <span className="font-label-sm text-label-sm">{S.reservations} réservation{S.reservations > 1 ? 's' : ''} • {encaisse}% encaissé</span>
        </div>
        <div className={BARRE}><div className="bg-gradient-to-r from-tertiary-container to-tertiary h-full rounded-full shadow-[0_0_8px_#4cd7f6]" style={{ width: `${encaisse}%` }} /></div>
      </div>

      <div className={CARTE}>
        <div className="flex items-start justify-between">
          <div>
            <span className={LABEL}>Entrées validées</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-headline-lg text-headline-lg font-extrabold text-on-surface">{scannes}</span>
              <span className="font-body-md text-body-md text-on-surface-variant">/ {jauge} billets vendus</span>
            </div>
          </div>
          <div className={ICONE}><span className="material-symbols-outlined">qr_code_scanner</span></div>
        </div>
        <div className={PIED}>
          <span className="font-bold text-tertiary flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-tertiary animate-pulse" /> {Math.round(pct)}% des billets utilisés</span>
          <span className="font-label-sm text-label-sm text-error">{Math.max(0, jauge - scannes)} restants</span>
        </div>
        <div className={BARRE}><div className="bg-tertiary h-full rounded-full transition-all duration-500" style={{ width: `${pct}%` }} /></div>
      </div>

      <div className={CARTE}>
        <div className="flex items-start justify-between">
          <div>
            <span className={LABEL}>Bénévoles</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-headline-lg text-headline-lg font-extrabold text-tertiary">{benevoles}</span>
              <span className="font-headline-sm text-title-md font-bold text-on-surface">acceptés</span>
            </div>
          </div>
          <div className={ICONE}><span className="material-symbols-outlined">badge</span></div>
        </div>
        <div className={PIED}>
          <span className="font-bold text-tertiary flex items-center gap-1"><span className="material-symbols-outlined text-xs">hub</span> {poles} mission{poles > 1 ? 's' : ''}</span>
          <span className="font-label-sm text-label-sm text-tertiary">{couverture}% des postes pourvus</span>
        </div>
        <div className={BARRE}><div className="bg-tertiary h-full rounded-full shadow-[0_0_8px_#4cd7f6]" style={{ width: `${couverture}%` }} /></div>
      </div>

      <div className={CARTE}>
        <div className="flex items-start justify-between">
          <div>
            <span className={LABEL}>Taux de Remplissage</span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="font-headline-lg text-headline-lg font-extrabold text-on-surface">{remplissage}</span>
              <span className="font-headline-sm text-title-md text-tertiary font-bold">%</span>
            </div>
          </div>
          <div className={ICONE}><span className="material-symbols-outlined">confirmation_number</span></div>
        </div>
        <div className={PIED}>
          <span className="font-bold text-on-surface">{S.placesRestantes} places restantes</span>
          <span className="font-label-sm text-label-sm text-tertiary font-bold">{S.evenementsPublies} événement{S.evenementsPublies > 1 ? 's' : ''} publié{S.evenementsPublies > 1 ? 's' : ''}</span>
        </div>
        <div className={BARRE}><div className="bg-gradient-to-r from-tertiary-container to-tertiary h-full rounded-full shadow-[0_0_8px_#4cd7f6]" style={{ width: `${remplissage}%` }} /></div>
      </div>
    </section>
  );
}
