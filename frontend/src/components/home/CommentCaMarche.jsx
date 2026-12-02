// « Comment ca marche » : le parcours en 3 etapes, fidele au fonctionnement reel de la plateforme.
const ETAPES = [
  { icone: 'travel_explore', couleur: 'from-tertiary-container to-tertiary', titre: 'Découvrez', texte: 'Parcourez les événements par ville, catégorie ou budget, ou explorez la carte interactive de la Tunisie.' },
  { icone: 'confirmation_number', couleur: 'from-secondary to-primary-container', titre: 'Réservez en 2 clics', texte: 'Choisissez vos places : votre pass QR est généré immédiatement dans « Billetterie & QR ».' },
  { icone: 'qr_code_scanner', couleur: 'from-primary-container to-primary', titre: 'Présentez votre QR', texte: "À l'entrée, l'organisateur scanne votre pass : il est vérifié en direct et ne peut servir qu'une fois." },
];

export default function CommentCaMarche() {
  return (
    <section className="page py-space-xl">
      <div className="text-center max-w-2xl mx-auto mb-space-lg space-y-space-xs">
        <span className="font-label-sm text-label-sm uppercase tracking-widest text-primary font-bold">Simple et sécurisé</span>
        <h3 className="font-headline-lg text-headline-lg text-on-surface">Comment ça marche</h3>
        <p className="font-body-md text-body-md text-on-surface-variant">Du coup de cœur à l'entrée de la salle, tout se passe sur EVENTN.</p>
      </div>
      <ol className="relative grid grid-cols-1 md:grid-cols-3 gap-space-md">
        {/* ligne de liaison entre les etapes (grand ecran) */}
        <span aria-hidden="true" className="hidden md:block absolute top-10 left-[16%] right-[16%] h-0.5 bg-gradient-to-r from-tertiary via-secondary to-primary opacity-40" />
        {ETAPES.map((e, i) => (
          <li key={e.titre} className="relative flex flex-col items-center text-center gap-space-sm p-space-lg rounded-3xl bg-surface-container/60 backdrop-blur-md card-lift">
            <div className="relative">
              <span className={`w-20 h-20 rounded-full bg-gradient-to-br ${e.couleur} text-white flex items-center justify-center shadow-[0_0_30px_rgba(76,215,246,0.35)]`}>
                <span className="material-symbols-outlined text-4xl">{e.icone}</span>
              </span>
              <span className="absolute -top-1 -right-1 w-7 h-7 rounded-full bg-surface text-on-surface font-label-md font-black flex items-center justify-center ring-2 ring-tertiary">{i + 1}</span>
            </div>
            <h4 className="font-headline-sm text-title-md font-bold text-on-surface">{e.titre}</h4>
            <p className="font-body-sm text-body-sm text-on-surface-variant">{e.texte}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
