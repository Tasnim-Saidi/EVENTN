import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

// Bandeau final : deux portes d'entree (organiser / s'engager), adaptees au role
export default function AppelAction() {
  const { estOrganisateur } = useAuth();
  return (
    <section className="page pb-space-xl">
      <div className="relative overflow-hidden rounded-[2.5rem] p-space-lg md:p-space-xl bg-gradient-to-br from-tertiary-container/70 via-secondary-container/60 to-primary-container/70 bg-animated-text animate-gradient shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
        <span className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/10 blur-3xl animate-floaty" />
        <span className="absolute -bottom-20 left-1/4 w-72 h-72 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative grid grid-cols-1 lg:grid-cols-2 gap-space-lg items-center">
          <div className="space-y-space-sm">
            <h3 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg font-extrabold text-white leading-tight">
              Vous faites vivre la Tunisie ?<br />Faites-le savoir.
            </h3>
            <p className="font-body-md text-body-md text-white/85 max-w-lg">
              Publiez votre événement, vendez vos billets QR, recrutez vos bénévoles et suivez vos entrées en direct, gratuitement.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row lg:items-end xl:justify-end gap-space-sm">
            <Link to={estOrganisateur ? '/creer-un-evenement' : '/espace-organisateur'} className="inline-flex items-center justify-center gap-space-xs whitespace-nowrap px-space-lg py-3 rounded-full bg-white text-surface font-label-lg text-label-lg font-bold shadow-xl hover:scale-105 active:scale-95 transition-transform">
              <span className="material-symbols-outlined text-base">add_circle</span>{estOrganisateur ? 'Créer un événement' : 'Organiser un événement'}
            </Link>
            <Link to="/volontariat" className="inline-flex items-center justify-center gap-space-xs whitespace-nowrap px-space-lg py-3 rounded-full bg-black/25 backdrop-blur-md text-white font-label-lg text-label-lg font-bold ring-1 ring-white/40 hover:bg-black/35 transition-colors">
              <span className="material-symbols-outlined text-base">volunteer_activism</span>Devenir bénévole
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
