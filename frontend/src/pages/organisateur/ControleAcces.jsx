import { useScans } from '../../components/dashboard/useScans.js';
import ScanFeed from '../../components/dashboard/ScanFeed.jsx';
import { Erreur } from '../../components/common/Etat.jsx';

export default function ControleAcces() {
  const s = useScans();
  const pct = s.jauge > 0 ? Math.min(100, (s.scannes / s.jauge) * 100) : 0;
  return (
    <div className="w-full px-gutter py-space-md max-w-4xl space-y-space-lg">
      <div>
        <h1 className="font-headline-md text-headline-md font-bold text-on-surface">Contrôle d'accès</h1>
        <p className="font-body-md text-on-surface-variant">Saisissez le code inscrit sous le QR du participant. Chaque billet n'est accepté qu'une seule fois.</p>
      </div>
      {s.erreur && <Erreur message={s.erreur} onRetry={s.recharger} />}
      <div className="bg-surface-container-low rounded-xl p-space-md shadow-lg space-y-space-xs">
        <div className="flex items-center justify-between font-label-md text-on-surface-variant">
          <span>Entrées validées / billets vendus</span><span className="font-bold text-tertiary">{s.scannes} / {s.jauge}</span>
        </div>
        <div className="w-full bg-surface-container-highest h-2 rounded-full overflow-hidden"><div className="bg-tertiary h-full rounded-full transition-all" style={{ width: `${pct}%` }} /></div>
      </div>
      <ScanFeed etendu scans={s.scans} debit={s.debit} onColler={s.collerEtValider} onValider={s.valider} />
    </div>
  );
}
