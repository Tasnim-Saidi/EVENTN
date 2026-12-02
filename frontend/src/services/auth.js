import { api } from './api.js';

export const authApi = {
  inscription: (nom, email, motDePasse, extra = {}) => api.post('/auth/inscription', { nom, email, motDePasse, ...extra }),
  connexion: (email, motDePasse) => api.post('/auth/connexion', { email, motDePasse }), // -> { token, expiresAt, utilisateur }
  deconnexion: () => api.post('/auth/deconnexion'),
  moi: () => api.get('/auth/moi'),
  majProfil: (nom, organisation) => api.put('/auth/moi', { nom, organisation }),
  changerMotDePasse: (ancien, nouveau) => api.post('/auth/changer-mot-de-passe', { ancien, nouveau }),
  devenirOrganisateur: () => api.post('/auth/devenir-organisateur'),
  motDePasseOublie: (email) => api.post('/auth/mot-de-passe-oublie', { email }),
  reinitialiser: (token, motDePasse) => api.post('/auth/reinitialiser-mot-de-passe', { token, motDePasse }),
  verifierEmail: (token) => api.post('/auth/verifier-email', { token }),
  renvoyerVerification: () => api.post('/auth/renvoyer-verification'),
};
