import { Link } from 'react-router-dom';
import SafeImg from '../SafeImg.jsx';
import { TON_BADGE } from '../../services/partage.js';

export default function EventCard({ event, onReserve }) {
  const { image, price } = event;

  return (
    <div className={`group flex flex-col bg-surface-container-low rounded-3xl overflow-hidden shadow-lg card-lift ${event.hoverShadow} transition-all duration-300`}>
      <Link to={`/evenements/${event.id}`} aria-label={`Voir ${event.title}`} className="relative block w-full h-56 overflow-hidden bg-gradient-to-br from-secondary-container/60 via-surface-container-high to-tertiary-container/40">
        {image.type === 'img' ? (
          <SafeImg
            alt={image.alt}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            src={image.src}
          />
        ) : (
          <div
            className="w-full h-full bg-cover bg-center group-hover:scale-105 transition-transform duration-500"
            data-alt={image.alt}
            style={{ backgroundImage: `url('${image.src}')` }}
          ></div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-surface-container-low via-transparent to-black/40"></div>
        <div className="absolute top-space-sm left-space-sm flex items-center gap-space-xs">
          <span className={`px-space-sm py-0.5 rounded-full ${event.categoryClass} font-label-sm text-label-sm uppercase font-bold tracking-wider`}>{event.categoryLabel}</span>
          <span className={`px-space-sm py-0.5 rounded-full bg-surface-container-lowest/80 backdrop-blur-md ${event.regionClass} font-label-sm text-label-sm`}>{event.region}</span>
        </div>
        <div className="absolute top-space-sm right-space-sm bg-surface-container-lowest/90 px-space-xs py-1.5 rounded-2xl text-center min-w-[48px]">
          <span className={`block font-headline-sm text-title-md ${event.dayClass} font-bold`}>{event.day}</span>
          <span className="block font-label-sm text-[10px] text-on-surface-variant uppercase">{event.month}</span>
        </div>
        <div className="absolute bottom-space-sm left-space-sm right-space-sm flex flex-wrap items-center gap-space-xs">
          {event.compte && <span className={`px-space-sm py-0.5 rounded-full font-label-sm text-label-sm font-bold shadow-md ${TON_BADGE[event.compte.ton]}`}>{event.compte.texte}</span>}
          {event.etat?.alerte && (
            <span className={`px-space-sm py-0.5 rounded-full font-label-sm text-label-sm font-bold shadow-md flex items-center gap-1 ${event.etat.complet ? 'bg-surface-container-highest text-on-surface-variant' : 'bg-primary-container text-on-primary animate-pulse'}`}>
              <span className="material-symbols-outlined text-xs">{event.etat.complet ? 'block' : 'local_fire_department'}</span>{event.etat.libelle}
            </span>
          )}
        </div>
      </Link>
      <div className="p-space-md flex-1 flex flex-col justify-between gap-space-md">
        <div className="space-y-space-xs">
          <div className="flex items-center gap-space-xs text-outline font-label-sm text-label-sm">
            {event.venueLine}
          </div>
          <h4 className={`font-title-md text-headline-sm text-on-surface font-bold ${event.titleHoverClass} transition-colors`}>
            <Link to={`/evenements/${event.id}`} className="focus:outline-none focus-visible:underline">{event.title}</Link>
          </h4>
          <p className="font-body-sm text-body-sm text-on-surface-variant line-clamp-2">
            {event.description}
          </p>
        </div>
        <div className="space-y-space-sm">
          <div>
            <div className="flex justify-between items-center text-label-sm font-label-sm mb-1">
              <span className="text-on-surface-variant">{event.gaugeLabel}</span>
              <span className={`${event.gaugeValueClass} font-bold`}>{event.gaugeValue}</span>
            </div>
            <div className="w-full h-2 rounded-full bg-surface-container-highest overflow-hidden">
              <div className={`h-full ${event.gaugeFillClass} rounded-full`} style={{ width: event.gaugeWidth }}></div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-space-xs">
            <div>
              <span className="block font-label-sm text-label-sm text-outline">{event.priceLabel}</span>
              {price.kind === 'tnd' ? (
                <span className={`font-headline-sm text-headline-sm font-bold ${price.colorClass}`}>{price.amount} <span className="text-sm font-normal text-tertiary">TND</span></span>
              ) : (
                <span className={`font-headline-sm text-headline-sm font-bold ${price.colorClass}`}>Gratuit <span className="text-[11px] font-normal text-on-surface-variant">{price.note}</span></span>
              )}
            </div>
            <button
              disabled={event.etat?.complet}
              className={`px-space-md py-space-xs rounded-full ${event.buttonClass} font-label-md text-label-md font-bold transition-all shadow-md active:scale-95 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed`}
              onClick={() => onReserve(event.reservation)}
            >
              {event.etat?.complet ? 'Complet' : event.buttonLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
