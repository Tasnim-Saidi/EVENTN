// Billetterie : reservations, billets QR et controle d'acces, via l'API (MySQL). Plus aucun stockage local.
import { api, qs } from './api.js';

const STATUT_BILLET = { VALIDE: 'valide', SCANNE: 'scanne', ANNULE: 'annule' };

// Reservation API -> forme utilisee par la page Billetterie
export function versBillet(r) {
  const b = r.billet;
  return {
    id: r.id,
    code: b?.code ?? '',
    qr: b?.qr ?? b?.code ?? '', // contenu signe par le serveur : c'est ce que le QR encode
    evenementId: r.evenementId,
    titre: r.evenementTitre,
    debut: r.evenementDebut,
    lieu: r.lieu,
    prixUnitaire: r.prixUnitaire,
    montantTotal: r.montantTotal,
    quantite: r.quantite,
    statut: r.statut === 'ANNULEE' ? 'annule' : STATUT_BILLET[b?.statut] ?? 'valide',
    paiement: r.statutPaiement,
    scanneLe: b?.scanneLe ?? null,
    creeLe: r.createdAt,
  };
}

export const billets = {
  lister: async () => (await api.get('/reservations/moi')).map(versBillet),
  reserver: async (evenementId, quantite) => versBillet(await api.post('/reservations', { evenementId, quantite })),
  annuler: (id) => api.delete(`/reservations/${id}`),
};

// ---- Gestion des reservations (organisateur / admin) ----
// Reservations d'un evenement (avec nom / e-mail du titulaire) : GET /evenements/{id}/reservations
export const reservationsEvenement = (evenementId) => api.get(`/evenements/${evenementId}/reservations`);
// Encaissement sur place : statut 'PAYE' | 'EN_ATTENTE'
export const majPaiement = (reservationId, statut) => api.patch(`/reservations/${reservationId}/paiement`, { statut });
// Suivi global (admin) : GET /admin/reservations
export const reservationsAdmin = (params) => api.get(`/admin/reservations${qs(params)}`);

// ---- Controle d'acces (organisateur) : validation cote serveur ----
// Retourne { ok, resultat, message, code, quantite, evenementTitre, titulaire }
export const scanner = (code) => api.post('/billets/scan', { code });
export const scansRecents = (limite = 12) => api.get(`/organisateur/scans?limite=${limite}`);
