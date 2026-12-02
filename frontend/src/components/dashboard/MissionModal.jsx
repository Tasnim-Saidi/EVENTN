import { useEffect, useState } from 'react';
import { listerMesEvenements } from '../../services/evenements.js';
import { volontariat } from '../../services/volontariat.js';
import { useToast } from '../../context/ToastContext.jsx';

const CHAMP = 'w-full bg-surface-container px-space-md py-2 rounded-lg text-on-surface placeholder:text-outline font-body-sm text-body-sm focus:outline-none focus:ring-1 focus:ring-tertiary';
const LABEL = 'font-label-md text-label-md text-on-surface-variant';
const ICONES = [['volunteer_activism', 'Général'], ['qr_code_2', 'Accueil & QR'], ['recycling', 'Éco-responsabilité'], ['memory', 'Technique'], ['security', 'Sécurité'], ['photo_camera', 'Média']];

// Publication d'une mission de volontariat (POST /missions) sur l'un des evenements de l'organisateur
export default function MissionModal({ mission, onClose, onCreated }) {
  const edition = !!mission;
  const b = mission?.brut;
  const toast = useToast();
  const [evenements, setEvenements] = useState(null);
  const [f, setF] = useState(b
    ? { evenementId: b.evenementId, titre: b.titre, lieu: b.lieu ?? '', avantage: b.avantage ?? '', quota: String(b.quota), icone: b.icone, description: b.description ?? '', statut: b.statut }
    : { evenementId: '', titre: '', lieu: '', avantage: '', quota: '10', icone: ICONES[0][0], description: '', statut: 'OUVERTE' });
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  const maj = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));

  useEffect(() => {
    listerMesEvenements()
      .then(({ evenements: l }) => { setEvenements(l); if (l[0] && !b) setF((v) => ({ ...v, evenementId: l[0].id })); })
      .catch((err) => { setEvenements([]); setErreur(err.message); });
  }, []);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function soumettre(e) {
    e.preventDefault();
    setErreur('');
    setEnvoi(true);
    try {
      const corps = {
        evenementId: Number(f.evenementId), titre: f.titre.trim(), lieu: f.lieu.trim() || null, avantage: f.avantage.trim() || null,
        quota: Number(f.quota), icone: f.icone, description: f.description.trim() || null, statut: f.statut,
      };
      if (edition) await volontariat.modifierMission(mission.id, corps);
      else await volontariat.creerMission(corps);
      toast(edition ? 'Mission modifiée' : 'Mission publiée');
      onCreated?.();
      onClose();
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-space-md bg-surface-container-lowest/80 backdrop-blur-md overflow-y-auto" onClick={onClose}>
      <form role="dialog" aria-modal="true" onSubmit={soumettre} onClick={(e) => e.stopPropagation()} className="w-full max-w-xl bg-surface-container-low rounded-xl p-space-lg shadow-2xl space-y-space-md my-auto">
        <div className="flex items-center justify-between">
          <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface">{edition ? `Modifier la mission ${mission.lettre}` : 'Publier une mission citoyenne'}</h3>
          <button type="button" onClick={onClose} aria-label="Fermer" className="text-on-surface-variant hover:text-on-surface p-1 rounded-lg"><span className="material-symbols-outlined">close</span></button>
        </div>
        {evenements && evenements.length === 0 && !erreur && !edition ? (
          <p className="font-body-md text-on-surface-variant">Créez d'abord un événement : une mission est toujours rattachée à l'un de vos événements.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-space-md">
            <div className="space-y-1 md:col-span-2">
              <label className={LABEL} htmlFor="mi-ev">Événement</label>
              <select id="mi-ev" className={CHAMP} required disabled={edition} value={f.evenementId} onChange={maj('evenementId')}>
                {edition && <option value={b.evenementId}>{b.evenementTitre}</option>}
                {!edition && (evenements ?? []).map((ev) => <option key={ev.id} value={ev.id}>{ev.titre}</option>)}
              </select>
            </div>
            <div className="space-y-1 md:col-span-2">
              <label className={LABEL} htmlFor="mi-titre">Intitulé de la mission</label>
              <input id="mi-titre" className={CHAMP} required maxLength={200} placeholder="Ex. Accueil & Scan QR Code" value={f.titre} onChange={maj('titre')} />
            </div>
            <div className="space-y-1">
              <label className={LABEL} htmlFor="mi-quota">Postes à pourvoir</label>
              <input id="mi-quota" type="number" min="1" max="10000" className={CHAMP} required value={f.quota} onChange={maj('quota')} />
            </div>
            <div className="space-y-1">
              <label className={LABEL} htmlFor="mi-icone">Pôle</label>
              <select id="mi-icone" className={CHAMP} value={f.icone} onChange={maj('icone')}>{ICONES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            </div>
            <div className="space-y-1">
              <label className={LABEL} htmlFor="mi-lieu">Lieu d'affectation</label>
              <input id="mi-lieu" className={CHAMP} maxLength={200} placeholder="Ex. Hall d'entrée" value={f.lieu} onChange={maj('lieu')} />
            </div>
            <div className="space-y-1">
              <label className={LABEL} htmlFor="mi-av">Avantage</label>
              <input id="mi-av" className={CHAMP} maxLength={200} placeholder="Ex. T-shirt staff, attestation" value={f.avantage} onChange={maj('avantage')} />
            </div>
            {edition && (
              <div className="space-y-1 md:col-span-2">
                <label className={LABEL} htmlFor="mi-statut">Candidatures</label>
                <select id="mi-statut" className={CHAMP} value={f.statut} onChange={maj('statut')}>
                  <option value="OUVERTE">Ouvertes</option><option value="FERMEE">Fermées (la mission n'apparaît plus aux bénévoles)</option>
                </select>
              </div>
            )}
            <div className="space-y-1 md:col-span-2">
              <label className={LABEL} htmlFor="mi-desc">Description</label>
              <textarea id="mi-desc" rows={3} className={CHAMP} maxLength={2000} value={f.description} onChange={maj('description')} />
            </div>
          </div>
        )}
        {erreur && <p role="alert" className="flex items-center gap-1 px-space-sm py-space-xs rounded-lg bg-error-container/30 text-error font-label-md"><span className="material-symbols-outlined text-base">error</span>{erreur}</p>}
        <div className="flex justify-end gap-space-sm">
          <button type="button" onClick={onClose} className="px-space-md py-2 rounded-lg bg-surface-container text-on-surface font-label-md font-semibold">Annuler</button>
          <button type="submit" disabled={envoi || (!edition && !evenements?.length)} className="px-space-lg py-2 rounded-lg bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary font-label-md font-bold hover:brightness-110 disabled:opacity-60">{envoi ? 'Enregistrement…' : edition ? 'Enregistrer' : 'Publier la mission'}</button>
        </div>
      </form>
    </div>
  );
}
