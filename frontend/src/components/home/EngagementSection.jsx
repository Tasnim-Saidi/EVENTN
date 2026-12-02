const POINTS = [
  ['verified_user', 'text-primary bg-primary/20', 'Billets QR infalsifiables', 'Un QR unique par billet, validé en quelques instants à l\'entrée.'],
  ['military_tech', 'text-secondary bg-secondary/20', 'Bénévolat récompensé', 'Chaque mission validée débloque des avantages et des attestations.'],
  ['account_balance_wallet', 'text-tertiary bg-tertiary/20', 'Simple et sans frais', 'Réservation gratuite en ligne, règlement en dinars à l\'entrée, annulation libre avant le début.'],
];

export default function EngagementSection() {
  return (
    <section className="page py-space-xl">
      <span className="font-label-sm text-label-sm uppercase tracking-widest text-tertiary font-bold">Nos engagements</span>
      <h3 className="font-headline-lg text-headline-lg text-on-surface mb-space-md">Pourquoi EVENTN</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-space-md">
        {POINTS.map(([ico, couleur, titre, texte]) => (
          <div key={titre} className="group p-space-lg rounded-3xl bg-surface-container/70 backdrop-blur-md card-lift flex flex-col gap-space-sm">
            <div className={`w-14 h-14 rounded-full ${couleur} flex items-center justify-center group-hover:rotate-12 group-hover:scale-110 transition-transform duration-300`}>
              <span className="material-symbols-outlined text-2xl">{ico}</span>
            </div>
            <h4 className="font-headline-sm text-title-md text-on-surface font-bold">{titre}</h4>
            <p className="font-body-sm text-body-sm text-on-surface-variant">{texte}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
