import { useCallback, useEffect, useState } from 'react';
import { scanner, scansRecents } from '../../services/billets.js';
import { statsOrganisateur } from '../../services/stats.js';

const hms = (iso) => new Date(iso).toLocaleTimeString('fr-FR');

// Journal d'acces (GET /organisateur/scans) -> lignes du flux
function versLigne(s) {
  if (s.resultat === 'OK') {
    return { id: s.id, type: 'ok', icone: 'check_circle', nom: s.titulaire ?? s.evenementTitre, heure: hms(s.date), pass: `Pass ${s.code}`, lieu: `${s.quantite} place(s)` };
  }
  return { id: s.id, type: 'rejet', icone: 'error', nom: `Scan rejeté ${s.code}`, heure: hms(s.date), message: s.message };
}

// Controle d'acces : tout est valide et enregistre par le backend (un billet n'est accepte qu'une fois)
export function useScans() {
  const [scans, setScans] = useState([]);
  const [compteurs, setCompteurs] = useState({ scannes: 0, jauge: 0, debit: 0 });
  const [erreur, setErreur] = useState(null);

  const recharger = useCallback(async () => {
    try {
      const [journal, st] = await Promise.all([scansRecents(12), statsOrganisateur()]);
      setScans(journal.map(versLigne));
      setCompteurs({ scannes: st.scans, jauge: st.billetsVendus, debit: st.scansDerniereHeure });
      setErreur(null);
    } catch (err) {
      setErreur(err.message);
    }
  }, []);

  useEffect(() => { recharger(); }, [recharger]);

  // Envoie le code (saisi, colle ou lu dans un QR) au serveur. Retourne { ok, message }.
  const valider = useCallback(async (code) => {
    try {
      const r = await scanner(code.trim());
      await recharger();
      return { ok: r.ok, message: r.ok ? `Billet valide : ${r.evenementTitre} (${r.quantite} place${r.quantite > 1 ? 's' : ''})` : r.message };
    } catch (err) {
      return { ok: false, message: err.message };
    }
  }, [recharger]);

  // Valide le code present dans le presse-papiers (copie depuis le QR d'un participant)
  const collerEtValider = useCallback(async () => {
    try {
      const texte = await navigator.clipboard.readText();
      if (!texte.trim()) return { ok: false, message: 'Le presse-papiers est vide.' };
      return await valider(texte);
    } catch {
      return { ok: false, message: "Lecture du presse-papiers refusée : saisissez le code dans le champ." };
    }
  }, [valider]);

  return { scans, ...compteurs, erreur, valider, collerEtValider, recharger };
}
