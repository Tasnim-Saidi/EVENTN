import { useNavigate } from 'react-router-dom';
import EventForm from '../components/common/EventForm.jsx';

export default function CreerEvenement() {
  const navigate = useNavigate();
  return (
    <div className="w-full px-gutter py-space-lg max-w-3xl mx-auto space-y-space-md">
      <div>
        <h1 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface">Créer un événement</h1>
        <p className="font-body-md text-on-surface-variant">Remplissez les 3 étapes : votre événement apparaît aussitôt dans « Découvrir ».</p>
      </div>
      <div className="bg-surface-container-low rounded-xl p-space-lg shadow-xl">
        <EventForm onDone={() => navigate('/decouvrir')} onCancel={() => navigate(-1)} />
      </div>
    </div>
  );
}
