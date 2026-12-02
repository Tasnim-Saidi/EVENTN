import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-space-sm px-gutter text-center">
      <span className="material-symbols-outlined text-tertiary text-4xl">explore_off</span>
      <h1 className="font-headline-md text-headline-md text-on-surface">Page introuvable</h1>
      <Link to="/decouvrir" className="px-space-md py-2 rounded-lg bg-tertiary-container text-on-tertiary font-label-md font-bold">Retour à l'accueil</Link>
    </div>
  );
}
