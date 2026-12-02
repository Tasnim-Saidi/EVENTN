// Volontariat : missions et candidatures via l'API (MySQL).
import { api, qs } from './api.js';

const TEINTES = ['bg-tertiary/10', 'bg-tertiary-container/20', 'bg-tertiary-container/30'];
const STATUT = { EN_ATTENTE: 'attente', ACCEPTEE: 'accepte', REFUSEE: 'refuse' };
const STATUT_API = { accepte: 'ACCEPTEE', refuse: 'REFUSEE' };

// Mission API -> forme utilisee par les composants (lettre A, B, C... pour l'affichage "Mission A")
export function versMission(m, index = 0) {
  return {
    id: m.id,
    lettre: String.fromCharCode(65 + (index % 26)),
    titre: m.titre,
    description: m.description,
    icone: m.icone || 'volunteer_activism',
    teinte: TEINTES[index % TEINTES.length],
    lieu: m.lieu || 'Lieu à préciser',
    avantage: m.avantage || '—',
    quota: m.quota,
    inscrits: m.inscrits,
    enAttente: m.enAttente,
    statut: m.statut,
    evenementId: m.evenementId,
    evenement: m.evenementTitre,
    maCandidatureId: m.maCandidatureId,
    maCandidatureStatut: m.maCandidatureStatut ? STATUT[m.maCandidatureStatut] : null,
    brut: m, // valeurs d'origine (formulaire d'edition)
  };
}

export function versCandidature(c) {
  return {
    id: c.id,
    nom: c.nom,
    email: c.email,
    etablissement: c.etablissement,
    competences: c.competences ?? [],
    mission: c.missionId, // id de la mission
    missionTitre: c.missionTitre,
    evenement: c.evenementTitre,
    dispo: c.disponibilite,
    statut: STATUT[c.statut] ?? 'attente',
    userId: c.utilisateurId,
    creeLe: c.createdAt,
  };
}

export const volontariat = {
  // Missions ouvertes d'evenements publies (page publique)
  missionsPubliques: async (evenementId) => (await api.get(`/missions${qs({ evenementId })}`)).map(versMission),
  // Missions des evenements de l'organisateur
  missions: async () => (await api.get('/organisateur/missions')).map(versMission),
  candidaturesRecues: async () => (await api.get('/organisateur/candidatures')).map(versCandidature),
  mesCandidatures: async () => (await api.get('/candidatures/moi')).map(versCandidature),

  postuler: async (missionId, { etablissement, competences, dispo }) =>
    versCandidature(await api.post(`/missions/${missionId}/candidatures`, { etablissement, competences, disponibilite: dispo })),
  retirer: (id) => api.delete(`/candidatures/${id}`),

  // statut : 'accepte' | 'refuse'
  traiter: async (id, statut) => versCandidature(await api.patch(`/candidatures/${id}`, { statut: STATUT_API[statut] })),
  assignerMission: async (id, missionId) => versCandidature(await api.patch(`/candidatures/${id}`, { missionId })),

  creerMission: (m) => api.post('/missions', m),
  // m : { titre, description, lieu, avantage, icone, quota, statut: 'OUVERTE' | 'FERMEE' }
  modifierMission: (id, m) => api.put(`/missions/${id}`, m),
  supprimerMission: (id) => api.delete(`/missions/${id}`),
};
