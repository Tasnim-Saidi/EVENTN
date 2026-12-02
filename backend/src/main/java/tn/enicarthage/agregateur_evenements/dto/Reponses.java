package tn.enicarthage.agregateur_evenements.dto;

import java.time.LocalDateTime;
import java.util.List;

/** Corps des reponses sortantes (aucun champ sensible : jamais de hash de mot de passe ni de token stocke). */
public final class Reponses {

    private Reponses() {
    }

    public record Utilisateur(int id, String nom, String email, String role, String statut, boolean emailVerifie,
                              String organisation, boolean organisateurVerifie, LocalDateTime createdAt) {
        public static Utilisateur de(tn.enicarthage.agregateur_evenements.model.Utilisateur u) {
            return new Utilisateur(u.id(), u.nom(), u.email(), u.role().name(), u.statut(), u.emailVerifie(),
                    u.organisation(), u.organisateurVerifie(), u.createdAt());
        }
    }

    public record Auth(String token, LocalDateTime expiresAt, Utilisateur utilisateur) {
    }

    public record Message(String message) {
    }

    public record Page<T>(List<T> elements, int page, int taille, long total, int totalPages) {
    }

    public record Categorie(int id, String nom) {
    }

    public record Lieu(int id, String nom, String adresse, String ville, Double latitude, Double longitude, String region) {
    }

    public record Source(int id, String nom, String url) {
    }

    public record Evenement(
            int id,
            String titre,
            String description,
            LocalDateTime dateDebut,
            LocalDateTime dateFin,
            double prix,
            String lienExterne,
            String imageUrl,
            int sourceId,
            int categorieId,
            int lieuId,
            Categorie categorie,
            Lieu lieu,
            Source source,
            Integer organisateurId,
            String organisateurNom,
            int capacite,
            long placesReservees,
            long placesRestantes,
            long placesScannees,
            int postesBenevoles,
            boolean publie,
            String moderation,
            LocalDateTime createdAt,
            LocalDateTime updatedAt) {
    }

    public record BilletInfo(String code, String qr, String statut, int quantite, LocalDateTime scanneLe) {
    }

    public record Reservation(
            int id,
            int evenementId,
            String evenementTitre,
            LocalDateTime evenementDebut,
            LocalDateTime evenementFin,
            String lieu,
            int quantite,
            double prixUnitaire,
            double montantTotal,
            String statut,
            String statutPaiement,
            LocalDateTime createdAt,
            BilletInfo billet,
            Integer utilisateurId,
            String utilisateurNom,
            String utilisateurEmail) {
    }

    public record Scan(boolean ok, String resultat, String message, String code, int quantite,
                       String evenementTitre, String titulaire, LocalDateTime scanneLe) {
    }

    public record ScanLog(int id, String resultat, String message, String code, int quantite,
                          String evenementTitre, String titulaire, LocalDateTime date) {
    }

    public record Mission(int id, int evenementId, String evenementTitre, String titre, String description,
                          String lieu, String avantage, String icone, int quota, long inscrits, long enAttente,
                          long restantes, String statut, LocalDateTime createdAt, Integer maCandidatureId,
                          String maCandidatureStatut) {
    }

    public record Candidature(int id, int missionId, String missionTitre, int evenementId, String evenementTitre,
                              int utilisateurId, String nom, String email, String etablissement,
                              List<String> competences, String disponibilite, String statut, LocalDateTime createdAt) {
    }
}
