import { useState } from 'react';

// <img> qui disparait (au lieu d'afficher une icone cassee) si le lien externe ne charge pas
export default function SafeImg({ fallback = null, ...props }) {
  const [erreur, setErreur] = useState(false);
  if (erreur) return fallback;
  return <img {...props} onError={() => setErreur(true)} />;
}
