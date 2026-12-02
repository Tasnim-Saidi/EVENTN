import { Link, useNavigate } from 'react-router-dom';
import SafeImg from './SafeImg.jsx';
import { HERO_IMAGE } from '../data/events.js';
import { Chargement, Erreur, Vide } from './common/Etat.jsx';

// Volet lateral : fiche de l'evenement selectionne sur la carte (donnees de l'API, voir services/carte.js)
export default function EventDrawer({ fiche: e, chargement, erreur, onRetry }) {
  const navigate = useNavigate();
  if (!e) {
    return (
      <aside className="w-full xl:w-[410px] 2xl:w-[440px] shrink-0 bg-surface-container-low/95 backdrop-blur-2xl shadow-[-8px_0_32px_rgba(0,0,0,0.6)] flex flex-col justify-center z-30">
        {chargement ? <Chargement texte="Chargement des événements…" />
          : erreur ? <Erreur message={erreur} onRetry={onRetry} />
          : <Vide icone="location_off" titre="Aucun événement géolocalisé" texte="Aucun événement à venir ne correspond à ces filtres." />}
      </aside>
    );
  }
  const gratuit = parseFloat(e.prix.montant) === 0;

  return (
    <aside className="w-full xl:w-[410px] 2xl:w-[440px] shrink-0 bg-surface-container-low/95 backdrop-blur-2xl shadow-[-8px_0_32px_rgba(0,0,0,0.6)] flex flex-col z-30 transition-transform duration-300">
      <div className="p-space-md flex items-center justify-between bg-surface-container/60">
        <div className="flex items-center gap-space-xs">
          <span className="material-symbols-outlined text-primary text-base">pin_drop</span>
          <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-bold">Événement Sélectionné</span>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-1 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest transition-colors">
            <span className="material-symbols-outlined text-lg">bookmark</span>
          </button>
          <button className="p-1 rounded-full text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest transition-colors">
            <span className="material-symbols-outlined text-lg">share</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-space-md flex flex-col gap-space-md">
        {/* Carte de l'evenement */}
        <div className="relative w-full h-48 rounded-xl overflow-hidden group shadow-xl bg-gradient-to-br from-secondary-container/60 via-surface-container-high to-tertiary-container/40">
          <SafeImg alt={e.titre} className="w-full h-48 object-cover group-hover:scale-105 transition-transform duration-700" src={e.imageUrl || HERO_IMAGE} />
          <div className="absolute inset-0 bg-gradient-to-t from-surface-container-lowest via-surface-container-lowest/40 to-transparent" />
          {e.tendance && (
            <div className="absolute top-space-sm left-space-sm flex items-center gap-1 bg-surface-container-lowest/80 backdrop-blur-md px-space-sm py-0.5 rounded-full">
              <span className="w-2 h-2 rounded-full bg-tertiary animate-pulse" />
              <span className="font-label-sm text-label-sm text-tertiary font-bold">{e.tendance}</span>
            </div>
          )}
          <div className="absolute top-space-sm right-space-sm px-space-sm py-0.5 rounded bg-tertiary-container text-on-tertiary-container font-label-sm text-label-sm font-bold shadow-[0_0_10px_#4cd7f6]">
            {e.badge}
          </div>
          <div className="absolute bottom-space-sm left-space-sm right-space-sm flex flex-col">
            <h3 className="font-headline-sm text-headline-sm font-bold text-on-surface tracking-tight leading-tight">{e.titre}</h3>
            <p className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1 mt-0.5">
              <span className="material-symbols-outlined text-xs text-primary">location_on</span>
              {e.lieu}
            </p>
          </div>
        </div>

        {/* Date et proximite */}
        <div className="grid grid-cols-2 gap-space-xs">
          <div className="p-space-sm rounded-lg bg-surface-container flex flex-col justify-center">
            <div className="flex items-center gap-1 text-tertiary mb-1">
              <span className="material-symbols-outlined text-sm">calendar_month</span>
              <span className="font-label-sm text-label-sm font-semibold">Date & Heure</span>
            </div>
            <span className="font-title-md text-title-md font-bold text-on-surface">{e.date.jour}</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">{e.date.horaire}</span>
          </div>
          <div className="p-space-sm rounded-lg bg-surface-container flex flex-col justify-center">
            <div className="flex items-center gap-1 text-secondary mb-1">
              <span className="material-symbols-outlined text-sm">navigation</span>
              <span className="font-label-sm text-label-sm font-semibold">Proximité</span>
            </div>
            <span className="font-title-md text-title-md font-bold text-on-surface">{e.proximite.km}</span>
            <span className="font-label-sm text-label-sm text-on-surface-variant">{e.proximite.depuis}</span>
          </div>
        </div>

        {/* Jauge de capacite */}
        <div className="p-space-md rounded-xl bg-surface-container-high/60 backdrop-blur-md flex flex-col gap-space-xs shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="material-symbols-outlined text-sm text-primary">local_activity</span>
              <span className="font-label-md text-label-md font-bold text-on-surface">Capacité Billetterie</span>
            </div>
            {e.capacite.alerte && (
              <span className="px-space-xs py-0.5 rounded font-label-sm text-label-sm bg-tertiary/20 text-tertiary font-bold animate-pulse">Épuisement Imminent</span>
            )}
          </div>
          <div className="w-full h-2 rounded-full bg-surface-container-lowest overflow-hidden mt-1">
            <div
              className="h-full rounded-full bg-gradient-to-r from-secondary-container via-tertiary to-tertiary-fixed shadow-[0_0_10px_#4cd7f6]"
              style={{ width: `${e.capacite.pct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-on-surface-variant font-label-sm text-label-sm pt-0.5">
            <span>{e.capacite.valides}</span>
            <span className="font-bold text-on-surface">{e.capacite.restantes}</span>
          </div>
        </div>

        {/* Prix et reservation */}
        <div className="flex items-center justify-between gap-space-sm pt-space-xs">
          <div className="flex flex-col">
            <span className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider">{e.prix.pass}</span>
            <div className="flex items-baseline gap-1">
              <span className="font-headline-sm text-headline-sm font-black text-on-surface">{gratuit ? 'Gratuit' : e.prix.montant}</span>
              {!gratuit && <span className="font-label-md text-label-md font-bold text-tertiary">TND</span>}
            </div>
          </div>
          <Link
            to={`/evenements/${e.id}`}
            className="flex-1 py-space-sm px-space-md rounded-xl font-label-lg text-label-lg text-on-tertiary font-bold bg-gradient-to-r from-tertiary-container to-tertiary shadow-[0_0_20px_#4cd7f6] hover:brightness-110 active:scale-95 transition-all text-center flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-base">qr_code_2</span>
            Réserver (Pass QR)
          </Link>
        </div>

        {/* A proximite */}
        <div className="flex flex-col gap-space-sm pt-space-sm">
          <div className="flex items-center justify-between">
            <h4 className="font-title-md text-title-md font-bold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-tertiary text-sm">hub</span>
              À proximité immédiate
            </h4>
            <span className="font-label-sm text-label-sm text-tertiary cursor-pointer hover:underline">Voir les {e.voirTous}</span>
          </div>
          {e.proches.map((p) => (
            <div key={p.id} onClick={() => navigate(`/evenements/${p.id}`)} className="p-space-sm rounded-lg bg-surface-container hover:bg-surface-container-high transition-all flex items-center justify-between cursor-pointer group">
              <div className="flex items-center gap-space-sm">
                <div className="w-10 h-10 rounded-lg bg-surface-container-highest flex items-center justify-center shrink-0">
                  <span className={`material-symbols-outlined ${p.couleur} text-lg`}>{p.icone}</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-title-md text-body-md font-semibold text-on-surface group-hover:text-primary transition-colors">{p.titre}</span>
                  <span className="font-label-sm text-label-sm text-on-surface-variant">{p.sous}</span>
                </div>
              </div>
              <span
                className={
                  p.gratuit
                    ? 'font-label-sm text-label-sm px-space-xs py-1 rounded bg-secondary-container/60 text-on-surface font-bold'
                    : 'font-label-sm text-label-sm px-space-xs py-1 rounded bg-surface-container-highest text-on-surface font-bold'
                }
              >
                {p.badge}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="p-space-sm px-space-md bg-surface-container-lowest flex items-center justify-between text-on-surface-variant font-label-sm text-label-sm">
        <span className="flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-tertiary" />
          Position géolocalisée
        </span>
        <span className="text-outline">Données en direct</span>
      </div>
    </aside>
  );
}
