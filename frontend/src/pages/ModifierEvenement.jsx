import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import EventForm from '../components/common/EventForm.jsx';
import { Chargement, Erreur } from '../components/common/Etat.jsx';
import { obtenirEvenement } from '../services/evenements.js';

export default function ModifierEvenement() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [evenement, setEvenement] = useState(null);
  const [erreur, setErreur] = useState(null);

  useEffect(() => {
    let actif = true;
    obtenirEvenement(id)
      .then((e) => actif && setEvenement(e))
      .catch((err) => actif && setErreur(err.status === 404 ? "Cet événement n'existe pas ou a été supprimé." : err.message));
    return () => { actif = false; };
  }, [id]);

  return (
    <div className="w-full px-gutter py-space-lg max-w-3xl mx-auto space-y-space-md">
      <Link to={`/evenements/${id}`} className="inline-flex items-center gap-1 font-label-md text-on-surface-variant hover:text-on-surface">
        <span className="material-symbols-outlined text-base">arrow_back</span>Retour à l'événement
      </Link>
      <div>
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface">Modifier l'événement</h1>
        <p className="font-body-md text-on-surface-variant">Les modifications sont visibles immédiatement par les participants.</p>
      </div>
      <div className="bg-surface-container-low rounded-xl p-space-lg shadow-xl">
        {erreur ? <Erreur message={erreur} /> : !evenement ? <Chargement /> : (
          <EventForm evenement={evenement} onDone={(e) => navigate(`/evenements/${e.id}`)} onCancel={() => navigate(-1)} />
        )}
      </div>
    </div>
  );
}
