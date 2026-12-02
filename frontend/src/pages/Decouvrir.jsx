import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useEvenements } from '../hooks/useEvenements.js';
import useReservation from '../hooks/useReservation.js';
import HeroSection from '../components/home/HeroSection';
import StatsSection from '../components/home/StatsSection';
import EventsSection from '../components/home/EventsSection';
import EngagementSection from '../components/home/EngagementSection';
import CategoriesSection from '../components/home/CategoriesSection';
import CommentCaMarche from '../components/home/CommentCaMarche';
import AppelAction from '../components/home/AppelAction';
import ReservationModal from '../components/common/ReservationModal';
import { aLaUne, filtrer, filtresInitiaux, versCarte } from '../services/accueil.js';
import { statsPubliques } from '../services/stats.js';
import { useAsync } from '../hooks/useAsync.js';

const STATS_VIDES = { villes: 0, evenements: 0, ajoutes: 0, billets: 0, benevoles: 0 };

// Page « Découvrir » (design d'origine) alimentee par GET /evenements et GET /statistiques/publiques
export default function Decouvrir() {
  const { evenements, chargement, erreur, recharger } = useEvenements();
  const statsApi = useAsync(statsPubliques, STATS_VIDES);
  const reservation = useReservation();
  const [params] = useSearchParams();
  const qUrl = params.get('q') ?? '';
  const [filtres, setFiltres] = useState(() => filtresInitiaux(qUrl));
  const [puce, setPuce] = useState('all');
  const [tri, setTri] = useState('date');

  // La recherche du header (?q=...) met a jour le filtre meme si on est deja sur la page
  useEffect(() => { setFiltres((f) => ({ ...f, query: qUrl })); }, [qUrl]);

  const cartes = useMemo(() => evenements.map(versCarte), [evenements]);
  const visibles = useMemo(() => {
    const liste = [...filtrer(cartes, filtres, puce)];
    const cle = { date: (e) => e.brut.debut.getTime(), 'prix-asc': (e) => e.prix, 'prix-desc': (e) => -e.prix }[tri];
    return liste.sort((a, b) => cle(a) - cle(b));
  }, [cartes, filtres, puce, tri]);
  const base = filtresInitiaux('');
  const filtresActifs = puce !== 'all' || filtres.query !== '' || filtres.governorate !== base.governorate || filtres.category !== base.category || filtres.priceMax !== base.priceMax;
  const reinitialiser = useCallback(() => { setFiltres(filtresInitiaux('')); setPuce('all'); }, []);
  const unique = useMemo(() => {
    const e = aLaUne(evenements);
    return e ? versCarte(e) : null;
  }, [evenements]);
  const stats = statsApi.donnees; // chiffres calcules par MySQL (0 tant que la requete n'a pas abouti)

  const majFiltres = useCallback((patch) => setFiltres((f) => ({ ...f, ...patch })), []);
  const allerAuxEvenements = useCallback(() => document.getElementById('evenements')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), []);

  return (
    <div className="flex flex-col w-full">
      <div className="relative w-full overflow-hidden">
        {/* Top Ambient Glows */}
        <div className="absolute -top-40 left-1/4 w-96 h-96 bg-tertiary-container/30 rounded-full blur-[140px] pointer-events-none"></div>
        <div className="absolute top-20 right-10 w-[500px] h-[500px] bg-secondary-container/25 rounded-full blur-[160px] pointer-events-none"></div>
        <div className="absolute top-96 left-10 w-80 h-80 bg-tertiary-container/20 rounded-full blur-[130px] pointer-events-none"></div>

        <HeroSection aLaUne={unique} onReserve={reservation.openModal} filtres={filtres} onFiltres={majFiltres} onSearch={allerAuxEvenements} />
        <StatsSection stats={stats} />
        <CategoriesSection cartes={cartes} onChoisir={(id) => { setPuce(id); allerAuxEvenements(); }} />
        <EventsSection
          cartes={visibles}
          puce={puce}
          onPuce={setPuce}
          onReserve={reservation.openModal}
          chargement={chargement}
          erreur={erreur}
          onRetry={recharger}
          tri={tri}
          onTri={setTri}
          onReset={reinitialiser}
          filtresActifs={filtresActifs}
        />
        <CommentCaMarche />
        <EngagementSection />
        <AppelAction />
      </div>
      <ReservationModal reservation={reservation} />
    </div>
  );
}
