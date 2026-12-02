import { Link } from 'react-router-dom';
import SafeImg from '../SafeImg.jsx';

// `vm` = evenement a la une (voir services/accueil.js)
export default function FeaturedEventCard({ vm, onReserve }) {
  if (!vm) return null;
  return (
    <div className="relative w-full rounded-[2rem] overflow-hidden bg-surface-container-lowest shadow-[0_12px_40px_rgba(0,0,0,0.6)]">
    <div className="relative w-full h-[360px] sm:h-[400px] lg:h-[420px] bg-gradient-to-br from-secondary-container/60 via-surface-container-high to-tertiary-container/40">
    <SafeImg alt={vm.image.alt} className="w-full h-full object-cover object-center transform scale-100 hover:scale-105 transition-transform duration-700 brightness-90" src={vm.image.src}/>
    <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-surface-container-lowest/60 to-transparent"></div>
    <div className="absolute inset-0 bg-gradient-to-r from-surface-container-lowest/90 via-surface-container-lowest/30 to-transparent"></div>
    <div className="absolute top-space-md left-space-md right-space-md flex flex-wrap items-center justify-between gap-space-sm">
    <div className="flex items-center gap-space-xs bg-surface-container-lowest/80 backdrop-blur-md px-space-sm py-1 rounded-full shadow-[0_0_15px_rgba(76,215,246,0.35)]"><span className="font-label-sm text-label-sm text-tertiary font-bold">À la une</span></div>
    <div className="flex items-center gap-space-xs bg-surface-container-lowest/80 backdrop-blur-md px-space-sm py-1 rounded-full text-tertiary">
    <span className="font-label-sm text-label-sm">{vm.dateLongue} • {vm.heure}</span>
    </div>
    </div>
    <div className="absolute bottom-0 left-0 w-full p-space-md sm:p-space-lg lg:p-space-xl flex flex-col lg:flex-row items-start lg:items-end justify-between gap-space-md">
    <div className="space-y-space-xs max-w-2xl">
    <div className="flex items-center gap-space-xs">
    <span className="px-space-xs py-0.5 rounded-full bg-primary text-on-primary font-label-sm text-label-sm uppercase">{vm.lieuCourt}</span>
    <span className="px-space-xs py-0.5 rounded-full bg-surface-container-highest text-secondary font-label-sm text-label-sm">{vm.categoryLabel}</span>
    </div>
    <h2 className="font-headline-lg text-headline-lg text-on-surface leading-tight drop-shadow-md">
                      <Link to={`/evenements/${vm.id}`}>{vm.title}</Link>
                    </h2>
    <p className="font-body-md text-body-md text-on-surface-variant line-clamp-2">
                      {vm.description}
                    </p>
    </div>
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-space-sm w-full lg:w-auto bg-surface-container-high/90 backdrop-blur-xl p-space-sm rounded-3xl shadow-[0_8px_32px_rgba(0,0,0,0.5)]"><div className="flex flex-col px-space-sm py-1 justify-center"><span className="font-label-sm text-label-sm text-on-surface-variant">{vm.price.kind === 'free' ? 'Inscription' : 'Pass standard'}</span><div className="flex items-baseline gap-1"><span className="font-headline-sm text-headline-sm text-tertiary font-bold">{vm.price.kind === 'free' ? 'Gratuit' : vm.price.amount}</span>{vm.price.kind !== 'free' && <span className="font-label-sm text-label-sm text-on-surface font-semibold">TND</span>}</div></div><button className="flex items-center justify-center gap-space-xs px-space-lg py-space-sm rounded-full bg-gradient-to-r from-tertiary-container via-tertiary to-secondary text-on-tertiary-container font-label-lg text-label-lg font-bold shadow-[0_0_20px_rgba(76,215,246,0.4)] hover:brightness-110 active:scale-95 transition-all cursor-pointer" onClick={() => onReserve(vm.reservation)}>Réserver</button></div>
    </div>
    </div>
    </div>
  );
}
