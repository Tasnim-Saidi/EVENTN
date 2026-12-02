import { useEffect, useState } from 'react';
import { chargerRefs, referentiel } from '../../services/refs.js';
import { creerEvenement, modifierEvenement, versInputLocal, versIsoLocal } from '../../services/evenements.js';
import { useToast } from '../../context/ToastContext.jsx';

const CHAMP = 'w-full bg-surface-container px-space-md py-2 rounded-lg text-on-surface placeholder:text-outline font-body-sm text-body-sm focus:outline-none focus:ring-1 focus:ring-tertiary';
const LABEL = 'font-label-md text-label-md text-on-surface-variant';

const VIDE = { titre: '', description: '', categorieId: '', lieuId: '', sourceId: '', dateDebut: '', dateFin: '', prix: '0', lienExterne: '', imageUrl: '', jauge: '', postes: '' };

// Titre d'etape numerote et marque de champ obligatoire
function Etape({ n, titre, aide }) {
  return (
    <legend className="flex items-center gap-space-sm mb-1">
      <span className="w-7 h-7 rounded-full bg-gradient-to-br from-tertiary-container to-tertiary text-on-tertiary font-label-md font-black flex items-center justify-center">{n}</span>
      <span>
        <span className="block font-title-md text-title-md font-bold text-on-surface">{titre}</span>
        {aide && <span className="block font-label-sm text-label-sm text-on-surface-variant">{aide}</span>}
      </span>
    </legend>
  );
}
const Requis = () => <span className="text-primary" aria-hidden="true">*</span>;

// Formulaire de creation (POST /evenements) ou d'edition (PUT /evenements/{id}) si `evenement` est fourni.
// Le token est ajoute automatiquement par api.js.
export default function EventForm({ evenement, onDone, onCancel }) {
  const edition = !!evenement;
  const toast = useToast();
  const [refs, setRefs] = useState(null);
  const [f, setF] = useState(VIDE);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState('');
  // Creation d'un lieu a la volee (POST /lieux, autorise aux organisateurs) : coordonnees GPS pour la carte
  const [lieu, setLieu] = useState(null); // null = formulaire ferme
  const [envoiLieu, setEnvoiLieu] = useState(false);

  async function creerLieu() {
    setErreur('');
    if (!lieu.nom.trim() || !lieu.ville.trim()) {
      setErreur('Le nom et la ville du lieu sont obligatoires.');
      return;
    }
    setEnvoiLieu(true);
    try {
      const cree = await referentiel.creer('lieux', {
        nom: lieu.nom.trim(), ville: lieu.ville.trim(), adresse: lieu.adresse.trim() || null,
        latitude: lieu.latitude === '' ? null : Number(lieu.latitude),
        longitude: lieu.longitude === '' ? null : Number(lieu.longitude),
      });
      setRefs(await chargerRefs(true));
      setF((v) => ({ ...v, lieuId: cree.id }));
      setLieu(null);
      toast(`Lieu « ${cree.nom} » ajouté`);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoiLieu(false);
    }
  }

  useEffect(() => {
    chargerRefs().then((r) => {
      setRefs(r);
      if (evenement) {
        setF({
          titre: evenement.titre,
          description: evenement.description ?? '',
          categorieId: evenement.categorie.id,
          lieuId: evenement.lieu.id,
          sourceId: evenement.source?.id ?? r.sources[0]?.id ?? '',
          dateDebut: versInputLocal(evenement.debut),
          dateFin: versInputLocal(evenement.fin),
          prix: String(evenement.prix),
          lienExterne: evenement.lienExterne ?? '',
          imageUrl: evenement.imageUrl ?? '',
          jauge: evenement.jauge ?? '',
          postes: evenement.postes || '',
        });
      } else {
        setF((v) => ({ ...v, categorieId: r.categories[0]?.id ?? '', lieuId: r.lieux[0]?.id ?? '', sourceId: r.sources[0]?.id ?? '' }));
      }
    }).catch((err) => setErreur(err.message));
  }, [evenement]);

  const maj = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));

  async function soumettre(e) {
    e.preventDefault();
    setErreur('');
    if (f.dateFin && f.dateFin < f.dateDebut) {
      setErreur('La date de fin doit être après la date de début.');
      return;
    }
    setEnvoi(true);
    try {
      const payload = {
        titre: f.titre.trim(),
        description: f.description.trim() || null,
        dateDebut: versIsoLocal(f.dateDebut),
        dateFin: versIsoLocal(f.dateFin),
        prix: Number(f.prix) || 0,
        lienExterne: f.lienExterne.trim() || null,
        imageUrl: f.imageUrl.trim() || null,
        capacite: Number(f.jauge) || null, // vide : le serveur applique la capacite par defaut
        postesBenevoles: Number(f.postes) || 0,
        sourceId: Number(f.sourceId),
        categorieId: Number(f.categorieId),
        lieuId: Number(f.lieuId),
      };
      const enregistre = edition ? await modifierEvenement(evenement.id, payload) : await creerEvenement(payload);
      toast(edition ? 'Événement modifié avec succès !' : 'Événement publié avec succès !');
      onDone?.(enregistre);
    } catch (err) {
      setErreur(err.message);
    } finally {
      setEnvoi(false);
    }
  }

  if (!refs) {
    return erreur
      ? <p role="alert" className="flex items-center gap-1 px-space-sm py-space-xs rounded-lg bg-error-container/30 text-error font-label-md"><span className="material-symbols-outlined text-base">error</span>{erreur}</p>
      : <p className="text-on-surface-variant font-body-sm">Chargement du formulaire…</p>;
  }

  return (
    <form className="space-y-space-lg" onSubmit={soumettre}>
      {/* ---------- 1. L'essentiel ---------- */}
      <fieldset className="space-y-space-sm">
        <Etape n={1} titre="L'essentiel" aide="Ce que les participants verront en premier." />
        <div className="space-y-1">
          <label className={LABEL} htmlFor="ev-titre">Titre de l'événement <Requis /></label>
          <input id="ev-titre" className={CHAMP} placeholder="Ex. Nuit de la Robotique 2026" required maxLength={200} value={f.titre} onChange={maj('titre')} />
        </div>
        <div className="space-y-1">
          <label className={LABEL} htmlFor="ev-cat">Catégorie <Requis /></label>
          <select id="ev-cat" className={CHAMP} value={f.categorieId} onChange={maj('categorieId')} required>
            {refs.categories.map((c) => <option key={c.id} value={c.id}>{c.nom}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className={LABEL} htmlFor="ev-desc">Description</label>
          <textarea id="ev-desc" rows={4} className={CHAMP} placeholder="Programme, public visé, informations pratiques…" value={f.description} onChange={maj('description')} />
        </div>
      </fieldset>

      {/* ---------- 2. Quand et où ---------- */}
      <fieldset className="space-y-space-sm">
        <Etape n={2} titre="Quand et où" aide="La date de fin est facultative." />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-sm">
          <div className="space-y-1">
            <label className={LABEL} htmlFor="ev-debut">Début <Requis /></label>
            <input id="ev-debut" type="datetime-local" className={CHAMP} required value={f.dateDebut} onChange={maj('dateDebut')} />
          </div>
          <div className="space-y-1">
            <label className={LABEL} htmlFor="ev-fin">Fin</label>
            <input id="ev-fin" type="datetime-local" className={CHAMP} min={f.dateDebut || undefined} value={f.dateFin} onChange={maj('dateFin')} />
          </div>
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className={LABEL} htmlFor="ev-lieu">Lieu <Requis /></label>
            <button type="button" onClick={() => setLieu(lieu ? null : { nom: '', ville: '', adresse: '', latitude: '', longitude: '' })} className="font-label-sm text-label-sm text-tertiary hover:underline">
              {lieu ? 'Annuler' : 'Mon lieu n\'est pas dans la liste'}
            </button>
          </div>
          <select id="ev-lieu" className={CHAMP} value={f.lieuId} onChange={maj('lieuId')} required>
            {refs.lieux.map((l) => <option key={l.id} value={l.id}>{l.nom} — {l.ville}</option>)}
          </select>
        </div>
        {lieu && (
          <div className="grid grid-cols-2 md:grid-cols-6 gap-space-sm p-space-sm rounded-lg bg-surface-container-high/60">
            <input aria-label="Nom du lieu" placeholder="Nom du lieu" maxLength={150} className={`${CHAMP} col-span-2`} value={lieu.nom} onChange={(e) => setLieu({ ...lieu, nom: e.target.value })} />
            <input aria-label="Ville" placeholder="Ville" maxLength={100} className={CHAMP} value={lieu.ville} onChange={(e) => setLieu({ ...lieu, ville: e.target.value })} />
            <input aria-label="Adresse" placeholder="Adresse" maxLength={255} className={`${CHAMP} col-span-2 md:col-span-3`} value={lieu.adresse} onChange={(e) => setLieu({ ...lieu, adresse: e.target.value })} />
            <input aria-label="Latitude" placeholder="Latitude" title="Ex. 36.80" type="number" step="any" className={CHAMP} value={lieu.latitude} onChange={(e) => setLieu({ ...lieu, latitude: e.target.value })} />
            <input aria-label="Longitude" placeholder="Longitude" title="Ex. 10.18" type="number" step="any" className={CHAMP} value={lieu.longitude} onChange={(e) => setLieu({ ...lieu, longitude: e.target.value })} />
            <p className="col-span-2 md:col-span-3 self-center font-label-sm text-label-sm text-on-surface-variant">Facultatif : les coordonnées placent l'événement sur la carte.</p>
            <button type="button" disabled={envoiLieu} onClick={creerLieu} className="md:col-span-1 px-space-md py-2 rounded-lg bg-tertiary-container text-on-tertiary font-label-md font-bold hover:brightness-110 disabled:opacity-60">
              {envoiLieu ? '…' : 'Ajouter'}
            </button>
          </div>
        )}
      </fieldset>

      {/* ---------- 3. Billets ---------- */}
      <fieldset className="space-y-space-sm">
        <Etape n={3} titre="Billets" aide="Les participants reçoivent un billet QR à présenter à l'entrée." />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-sm">
          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className={LABEL} htmlFor="ev-prix">Prix d'une place (TND) <Requis /></label>
              <button type="button" onClick={() => setF((v) => ({ ...v, prix: '0' }))} className={`font-label-sm text-label-sm hover:underline ${Number(f.prix) === 0 ? 'text-on-surface-variant' : 'text-tertiary'}`}>
                {Number(f.prix) === 0 ? 'Événement gratuit ✓' : 'Rendre gratuit'}
              </button>
            </div>
            <input id="ev-prix" type="number" min="0" step="0.5" className={CHAMP} required value={f.prix} onChange={maj('prix')} />
          </div>
          <div className="space-y-1">
            <label className={LABEL} htmlFor="ev-jauge">Nombre de places</label>
            <input id="ev-jauge" type="number" min="1" className={CHAMP} placeholder="500 par défaut" value={f.jauge} onChange={maj('jauge')} />
          </div>
        </div>
        <p className="font-label-md text-label-md text-on-surface-variant flex items-center gap-1">
          <span className="material-symbols-outlined text-base text-tertiary">info</span>
          {Number(f.prix) > 0 ? `${Number(f.prix).toFixed(3)} TND par place, réglés à l'entrée` : 'Entrée gratuite, sur réservation'} • {f.jauge || 500} places
        </p>
      </fieldset>

      {/* ---------- Options avancees (repliees) ---------- */}
      <details className="group rounded-xl bg-surface-container/60 p-space-sm" open={edition && !!(f.imageUrl || f.lienExterne || Number(f.postes) > 0)}>
        <summary className="cursor-pointer list-none flex items-center justify-between font-label-lg text-label-lg font-bold text-on-surface">
          <span className="flex items-center gap-1"><span className="material-symbols-outlined text-base text-on-surface-variant">tune</span>Options avancées</span>
          <span className="material-symbols-outlined text-on-surface-variant group-open:rotate-180 transition-transform">expand_more</span>
        </summary>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-space-sm pt-space-sm">
          <div className="space-y-1 md:col-span-2">
            <label className={LABEL} htmlFor="ev-img">Image de couverture (lien)</label>
            <input id="ev-img" type="url" className={CHAMP} placeholder="https://…/affiche.jpg — sinon une image de la catégorie est utilisée" maxLength={500} value={f.imageUrl} onChange={maj('imageUrl')} />
          </div>
          <div className="space-y-1">
            <label className={LABEL} htmlFor="ev-postes">Bénévoles recherchés</label>
            <input id="ev-postes" type="number" min="0" className={CHAMP} placeholder="0" value={f.postes} onChange={maj('postes')} />
          </div>
          <div className="space-y-1">
            <label className={LABEL} htmlFor="ev-src">Source</label>
            <select id="ev-src" className={CHAMP} value={f.sourceId} onChange={maj('sourceId')} required>
              {refs.sources.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
            </select>
          </div>
          <div className="space-y-1 md:col-span-2">
            <label className={LABEL} htmlFor="ev-lien">Site web de l'événement</label>
            <input id="ev-lien" type="url" className={CHAMP} placeholder="https://…" maxLength={255} value={f.lienExterne} onChange={maj('lienExterne')} />
          </div>
        </div>
      </details>

      {erreur && (
        <p role="alert" className="flex items-center gap-1 px-space-sm py-space-xs rounded-lg bg-error-container/30 text-error font-label-md">
          <span className="material-symbols-outlined text-base">error</span>{erreur}
        </p>
      )}

      <div className="flex items-center justify-end gap-space-sm pt-space-xs">
        {onCancel && (
          <button type="button" onClick={onCancel} className="px-space-md py-2 rounded-lg bg-surface-container text-on-surface font-label-md text-label-md font-semibold">Annuler</button>
        )}
        <button type="submit" disabled={envoi} className="px-space-lg py-2.5 rounded-xl bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary font-label-lg text-label-lg font-bold shadow-lg hover:brightness-110 disabled:opacity-60 flex items-center gap-1">
          <span className="material-symbols-outlined text-base">{edition ? 'save' : 'rocket_launch'}</span>
          {envoi ? 'Enregistrement…' : edition ? 'Enregistrer les modifications' : "Publier l'événement"}
        </button>
      </div>
    </form>
  );
}
