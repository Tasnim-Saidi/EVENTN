// Petit utilitaire localStorage (tolerant aux navigateurs ou le stockage est bloque).
export function lire(cle, defaut) {
  try {
    const v = localStorage.getItem(cle);
    return v ? JSON.parse(v) : defaut;
  } catch { return defaut; }
}
export function ecrire(cle, valeur) {
  try { localStorage.setItem(cle, JSON.stringify(valeur)); } catch { /* ignore */ }
}
