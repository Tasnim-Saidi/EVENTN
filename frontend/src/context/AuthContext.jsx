import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/auth.js';
import { getToken, setToken } from '../services/api.js';
import { lire, ecrire } from '../services/stockage.js';

// Seul le profil public (nom, role...) est mis en cache pour l'affichage immediat ; le token est
// verifie aupres du serveur (GET /auth/moi) au chargement et la session est fermee si elle a expire.
const CLE_USER = 'eventn.user';
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [utilisateur, setUtilisateur] = useState(() => (getToken() ? lire(CLE_USER, null) : null));
  // true tant qu'un jeton existe mais que le profil n'a pas encore ete confirme par GET /auth/moi
  const [verification, setVerification] = useState(() => !!getToken() && !lire(CLE_USER, null));

  const vider = useCallback(() => {
    setToken(null);
    ecrire(CLE_USER, null);
    setUtilisateur(null);
  }, []);

  const memoriser = useCallback((u) => {
    ecrire(CLE_USER, u);
    setUtilisateur(u);
    return u;
  }, []);

  // Le backend renvoie 401 si le token est invalide / expire / revoque : on deconnecte proprement
  useEffect(() => {
    window.addEventListener('eventn:session-expiree', vider);
    return () => window.removeEventListener('eventn:session-expiree', vider);
  }, [vider]);

  // Revalidation de la session au demarrage (role a jour, compte suspendu, token expire...)
  useEffect(() => {
    if (!getToken()) return;
    authApi.moi().then(memoriser).catch((err) => {
      if (err.status === 401 || err.status === 403) vider();
    }).finally(() => setVerification(false));
  }, [memoriser, vider]);

  const connexion = useCallback(async (email, motDePasse) => {
    const { token, utilisateur: u } = await authApi.connexion(email, motDePasse);
    setToken(token);
    return memoriser(u);
  }, [memoriser]);

  const inscription = useCallback(async (nom, email, motDePasse) => {
    await authApi.inscription(nom, email, motDePasse);
    return connexion(email, motDePasse);
  }, [connexion]);

  const deconnexion = useCallback(async () => {
    try { await authApi.deconnexion(); } catch { /* le token local est supprime de toute facon */ }
    vider();
  }, [vider]);

  const rafraichir = useCallback(async () => memoriser(await authApi.moi()), [memoriser]);
  const devenirOrganisateur = useCallback(async () => memoriser(await authApi.devenirOrganisateur()), [memoriser]);

  const valeur = useMemo(
    () => ({
      utilisateur,
      connecte: !!utilisateur,
      verification,
      role: utilisateur?.role ?? 'VISITEUR',
      estOrganisateur: utilisateur?.role === 'ORGANIZER' || utilisateur?.role === 'ADMIN',
      estAdmin: utilisateur?.role === 'ADMIN',
      connexion,
      inscription,
      deconnexion,
      rafraichir,
      devenirOrganisateur,
    }),
    [utilisateur, verification, connexion, inscription, deconnexion, rafraichir, devenirOrganisateur],
  );
  return <AuthContext.Provider value={valeur}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

export const initiales = (nom = '') =>
  nom.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join('') || '?';
