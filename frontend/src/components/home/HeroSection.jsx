import HeroHeadline from './HeroHeadline';
import FeaturedEventCard from './FeaturedEventCard';
import SearchPanel from './SearchPanel';

export default function HeroSection({ aLaUne, onReserve, filtres, onFiltres, onSearch }) {
  return (
    <section className="page relative pt-space-md pb-space-lg">
      <div className="w-full flex flex-col gap-space-md">
        <HeroHeadline onExplore={onSearch} />
        {/* Recherche d'abord : c'est l'action principale */}
        <SearchPanel filtres={filtres} onFiltres={onFiltres} onSearch={onSearch} />
        <FeaturedEventCard vm={aLaUne} onReserve={onReserve} />
      </div>
    </section>
  );
}
