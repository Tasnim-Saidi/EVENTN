import { useEffect, useRef, useState } from 'react';
import { useToast } from '../../context/ToastContext.jsx';

const LIGNE = 'p-space-sm rounded-lg flex items-start gap-space-xs';

function Ligne({ s }) {
  if (s.type === 'rejet') {
    return (
      <div className={`${LIGNE} bg-error-container/30 text-on-error-container shadow-md`}>
        <span className="material-symbols-outlined text-error text-base shrink-0 mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>error</span>
        <div className="w-full flex flex-col min-w-0">
          <div className="flex items-center justify-between text-body-sm">
            <span className="font-bold text-error truncate">{s.nom}</span>
            <span className="text-error font-label-sm text-label-sm font-bold">{s.heure}</span>
          </div>
          <p className="font-label-sm text-label-sm text-error/90 mt-0.5">{s.message}</p>
        </div>
      </div>
    );
  }
  const staff = s.type === 'staff';
  return (
    <div className={`${LIGNE} bg-surface-container`}>
      <span className={`material-symbols-outlined ${staff ? 'text-secondary' : 'text-tertiary'} text-base shrink-0 mt-0.5`}>{s.icone}</span>
      <div className="w-full flex flex-col min-w-0">
        <div className="flex items-center justify-between text-body-sm">
          <span className="font-bold text-on-surface truncate">{s.nom}</span>
          <span className={`${staff ? 'text-secondary' : 'text-tertiary'} font-label-sm text-label-sm font-bold`}>{s.heure}</span>
        </div>
        <div className="flex items-center justify-between text-on-surface-variant text-label-sm font-label-sm gap-2">
          <span className="text-primary-fixed truncate">{s.pass}</span>
          <span className="text-secondary truncate">{s.lieu}</span>
        </div>
      </div>
    </div>
  );
}

// Controle d'acces : le champ de saisie d'abord (focus automatique), le resultat du dernier scan en grand
// (vert / rouge, lisible a l'entree), puis l'historique des derniers passages.
export default function ScanFeed({ scans, debit = 0, onColler, onValider, etendu = false }) {
  const toast = useToast();
  const [code, setCode] = useState('');
  const [dernier, setDernier] = useState(null); // { ok, message }
  const [envoi, setEnvoi] = useState(false);
  const champ = useRef(null);

  useEffect(() => { if (etendu) champ.current?.focus(); }, [etendu]);

  async function traiter(promesse) {
    setEnvoi(true);
    const r = await promesse;
    setEnvoi(false);
    setDernier(r);
    if (!etendu) toast(r.message, r.ok ? 'ok' : 'erreur');
    setCode('');
    champ.current?.focus(); // pret pour le billet suivant
  }

  function valider(e) {
    e.preventDefault();
    if (code.trim()) traiter(onValider(code));
  }

  return (
    <div className="flex flex-col space-y-space-md">
      <div className="bg-surface-container-low rounded-xl p-space-lg shadow-lg flex-1 flex flex-col gap-space-md">
        <div className="flex items-center justify-between gap-space-sm">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-tertiary">qr_code_scanner</span>
            <h3 className="font-title-md text-title-md font-bold text-on-surface">Valider un billet</h3>
          </div>
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-container text-tertiary font-label-sm text-label-sm">
            <span className="w-2 h-2 rounded-full bg-tertiary animate-ping" /> En direct
          </div>
        </div>

        <form onSubmit={valider} className="flex items-center gap-space-xs">
          <input
            ref={champ}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            aria-label="Code du billet"
            maxLength={500}
            placeholder="Saisissez ou collez le code du billet (TN-…)"
            className="flex-1 min-w-0 bg-surface-container px-space-md py-3 rounded-xl font-mono text-body-md text-on-surface placeholder:text-outline placeholder:font-body-md focus:outline-none focus:ring-2 focus:ring-tertiary"
          />
          <button type="submit" disabled={envoi || !code.trim()} className="px-space-md py-3 rounded-xl bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary font-label-lg font-bold hover:brightness-110 disabled:opacity-50">
            {envoi ? '…' : 'Valider'}
          </button>
        </form>
        <button
          onClick={() => traiter(onColler())}
          className="self-start -mt-space-xs inline-flex items-center gap-1 font-label-md text-label-md text-tertiary hover:underline"
        >
          <span className="material-symbols-outlined text-base">content_paste</span>Coller et valider le code copié
        </button>

        {dernier && (
          <div role="status" className={`flex items-center gap-space-sm p-space-md rounded-xl ${dernier.ok ? 'bg-tertiary-container/25 ring-1 ring-tertiary' : 'bg-error-container/30 ring-1 ring-error'}`}>
            <span className={`material-symbols-outlined text-4xl ${dernier.ok ? 'text-tertiary' : 'text-error'}`} style={{ fontVariationSettings: "'FILL' 1" }}>{dernier.ok ? 'check_circle' : 'cancel'}</span>
            <div>
              <div className={`font-headline-sm text-title-md font-black ${dernier.ok ? 'text-tertiary' : 'text-error'}`}>{dernier.ok ? 'Entrée autorisée' : 'Entrée refusée'}</div>
              <div className="font-body-sm text-body-sm text-on-surface">{dernier.message}</div>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <div className="font-label-sm text-label-sm text-on-surface-variant uppercase font-bold">Derniers passages</div>
          <div className={`space-y-2 font-mono text-body-sm ${etendu ? '' : 'max-h-[360px] overflow-y-auto'}`}>
            {scans.length === 0 && <p className="text-on-surface-variant font-body-sm">Aucun billet scanné pour le moment.</p>}
            {scans.map((s) => <Ligne key={s.id} s={s} />)}
          </div>
        </div>
      </div>

      <div className="bg-surface-container-low rounded-xl p-space-md shadow-lg flex items-center gap-space-sm">
        <span className="material-symbols-outlined text-2xl text-secondary">speed</span>
        <div className="font-headline-sm text-headline-sm font-bold text-on-surface">
          {debit} <span className="font-body-sm text-body-sm text-on-surface-variant font-normal">entrée{debit > 1 ? 's' : ''} validée{debit > 1 ? 's' : ''} dans la dernière heure</span>
        </div>
      </div>
    </div>
  );
}
