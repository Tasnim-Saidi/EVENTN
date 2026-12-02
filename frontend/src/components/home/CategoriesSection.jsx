import SafeImg from '../SafeImg.jsx';
import assets from '../../data/assets.js';

// Tuiles « Explorer par categorie » : photo + degrade aux couleurs de la rubrique, nombre reel d'evenements.
// Un clic applique la rubrique au filtre de la liste (meme etat que les puces « Tous / Tech & IA / ... »).
const TUILES = [
  { id: 'music', titre: 'Concerts & Festivals', sous: 'Scènes, DJ sets, nuits électro', icone: 'nightlife', image: assets.heroStage, degrade: 'from-primary-container/90 via-primary-container/40', lueur: 'group-hover:shadow-[0_0_30px_rgba(247,81,161,0.45)]' },
  { id: 'tech', titre: 'Tech & IA', sous: 'Hackathons, conférences, robotique', icone: 'terminal', image: assets.cardHackathon, degrade: 'from-tertiary-container/90 via-tertiary-container/40', lueur: 'group-hover:shadow-[0_0_30px_rgba(76,215,246,0.45)]' },
  { id: 'volontariat', titre: 'Missions citoyennes', sous: 'Écologie, solidarité, bénévolat', icone: 'volunteer_activism', image: assets.cardVolunteer, degrade: 'from-secondary-container/90 via-secondary-container/40', lueur: 'group-hover:shadow-[0_0_30px_rgba(210,187,255,0.45)]' },
  { id: 'business', titre: 'Startups & Écoles', sous: 'Salons, forums, carrière', icone: 'school', image: assets.cardForum, degrade: 'from-secondary/80 via-secondary/30', lueur: 'group-hover:shadow-[0_0_30px_rgba(210,187,255,0.45)]' },
  { id: 'sport', titre: 'Sport & Plein air', sous: 'Courses, marathons, tournois', icone: 'directions_run', image: assets.cardJazz, degrade: 'from-tertiary/80 via-tertiary/30', lueur: 'group-hover:shadow-[0_0_30px_rgba(76,215,246,0.45)]' },
];

export default function CategoriesSection({ cartes, onChoisir }) {
  const nombre = (id) => cartes.filter((c) => c.rubrique === id).length;
  return (
    <section className="page py-space-lg">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-space-xs mb-space-md">
        <div>
          <span className="font-label-sm text-label-sm uppercase tracking-widest text-tertiary font-bold">Envie de quoi ?</span>
          <h3 className="font-headline-lg text-headline-lg text-on-surface">Explorer par catégorie</h3>
        </div>
        <p className="font-body-sm text-body-sm text-on-surface-variant max-w-md">Choisissez un univers : la liste ci-dessous se met à jour instantanément.</p>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-space-sm">
        {TUILES.map((t, i) => {
          const n = nombre(t.id);
          return (
            <button
              key={t.id}
              onClick={() => onChoisir(t.id)}
              className={`group relative h-44 md:h-52 rounded-3xl overflow-hidden text-left shadow-lg card-lift transition-shadow ${t.lueur} ${i === 0 ? 'col-span-2 md:col-span-1' : ''}`}
            >
              <SafeImg alt="" src={t.image} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" />
              <div className={`absolute inset-0 bg-gradient-to-t ${t.degrade} to-transparent`} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <span className="absolute top-space-sm left-space-sm w-10 h-10 rounded-full bg-white/15 backdrop-blur-md text-white flex items-center justify-center group-hover:rotate-12 transition-transform">
                <span className="material-symbols-outlined">{t.icone}</span>
              </span>
              <span className="absolute top-space-sm right-space-sm px-2 py-0.5 rounded-full bg-black/40 backdrop-blur-md text-white font-label-sm text-label-sm font-bold">
                {n} événement{n > 1 ? 's' : ''}
              </span>
              <div className="absolute bottom-0 inset-x-0 p-space-sm">
                <div className="font-headline-sm text-title-md font-bold text-white leading-tight drop-shadow">{t.titre}</div>
                <div className="font-label-sm text-label-sm text-white/80 flex items-center gap-1">
                  {t.sous}
                  <span className="material-symbols-outlined text-sm opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all">arrow_forward</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
