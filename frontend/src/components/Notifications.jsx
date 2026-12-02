import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { billets } from '../services/billets.js';
import { compteARebours, TON_BADGE } from '../services/partage.js';

// Cloche du header : les prochains evenements de l'utilisateur (vrais billets).
// La pastille n'apparait que s'il a un evenement dans les 7 prochains jours.
export default function Notifications() {
  const { connecte } = useAuth();
  const { pathname } = useLocation();
  const [ouvert, setOuvert] = useState(false);
  const [prochains, setProchains] = useState(null);
  const zone = useRef(null);

  const charger = useCallback(async () => {
    try {
      const liste = await billets.lister();
      const maintenant = Date.now();
      setProchains(liste
        .filter((b) => b.statut === 'valide' && new Date(b.debut).getTime() + 6 * 3600000 > maintenant)
        .sort((a, b) => new Date(a.debut) - new Date(b.debut))
        .slice(0, 5));
    } catch {
      setProchains([]);
    }
  }, []);

  // Chargement a la connexion, puis a chaque ouverture du panneau (donnees fraiches sans appels inutiles)
  useEffect(() => { if (connecte) charger(); else setProchains(null); }, [connecte, charger]);
  useEffect(() => { if (ouvert) charger(); }, [ouvert, charger]);
  useEffect(() => { setOuvert(false); }, [pathname]);
  useEffect(() => {
    if (!ouvert) return undefined;
    const clic = (e) => !zone.current?.contains(e.target) && setOuvert(false);
    document.addEventListener('mousedown', clic);
    return () => document.removeEventListener('mousedown', clic);
  }, [ouvert]);

  if (!connecte) return null;
  const semaine = Date.now() + 7 * 86400000;
  const urgent = (prochains ?? []).some((b) => new Date(b.debut).getTime() < semaine);

  return (
    <div className="relative" ref={zone}>
      <button
        onClick={() => setOuvert((o) => !o)}
        aria-label={urgent ? 'Notifications : événement cette semaine' : 'Notifications'}
        aria-expanded={ouvert}
        className="relative p-space-xs rounded-full hover:bg-surface-container-high text-on-surface-variant hover:text-on-surface transition-colors"
      >
        <span className="material-symbols-outlined">notifications</span>
        {urgent && <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-primary rounded-full shadow-[0_0_8px_#ffb0cd]" />}
      </button>

      {ouvert && (
        <div className="absolute right-0 top-12 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-surface-container-high shadow-2xl p-space-sm space-y-space-xs animate-fade-up">
          <div className="px-space-xs pb-1 font-label-md text-label-md font-bold text-on-surface">Vos prochains événements</div>
          {prochains === null ? (
            <p className="px-space-xs py-space-sm font-body-sm text-on-surface-variant">Chargement…</p>
          ) : prochains.length === 0 ? (
            <div className="px-space-xs py-space-sm space-y-space-xs">
              <p className="font-body-sm text-body-sm text-on-surface-variant">Aucun événement à venir pour le moment.</p>
              <Link to="/decouvrir" className="inline-flex font-label-md text-tertiary hover:underline">Découvrir les événements →</Link>
            </div>
          ) : (
            <>
              {prochains.map((b) => {
                const cr = compteARebours(new Date(b.debut));
                return (
                  <Link key={b.id} to="/billetterie-qr" className="flex items-center gap-space-sm p-space-xs rounded-xl hover:bg-surface-container-highest transition-colors">
                    <span className="w-10 h-10 shrink-0 rounded-lg bg-surface-container flex items-center justify-center text-tertiary"><span className="material-symbols-outlined">qr_code_2</span></span>
                    <div className="min-w-0 flex-1">
                      <div className="font-label-md text-label-md font-bold text-on-surface truncate">{b.titre}</div>
                      <div className="font-label-sm text-label-sm text-on-surface-variant truncate">{b.lieu} • {b.quantite} place{b.quantite > 1 ? 's' : ''}</div>
                    </div>
                    <span className={`shrink-0 px-2 py-0.5 rounded-full font-label-sm text-[10px] font-bold ${TON_BADGE[cr.ton]}`}>{cr.texte}</span>
                  </Link>
                );
              })}
              <Link to="/billetterie-qr" className="block text-center pt-1 font-label-md text-tertiary hover:underline">Voir tous mes billets</Link>
            </>
          )}
        </div>
      )}
    </div>
  );
}
