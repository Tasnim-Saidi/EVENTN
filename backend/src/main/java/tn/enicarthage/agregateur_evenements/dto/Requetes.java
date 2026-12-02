package tn.enicarthage.agregateur_evenements.dto;

import java.time.LocalDateTime;
import java.util.List;

/** Corps des requetes entrantes (JSON -> records). */
public final class Requetes {

    private Requetes() {
    }

    public record Inscription(String nom, String email, String motDePasse, String role, String organisation) {
    }

    public record Connexion(String email, String motDePasse) {
    }

    public record Email(String email) {
    }

    public record Jeton(String token) {
    }

    public record Reinitialisation(String token, String motDePasse) {
    }

    public record Profil(String nom, String organisation) {
    }

    public record ChangementMotDePasse(String ancien, String nouveau) {
    }

    public record Evenement(
            String titre,
            String description,
            LocalDateTime dateDebut,
            LocalDateTime dateFin,
            double prix,
            String lienExterne,
            String imageUrl,
            Integer sourceId,
            int categorieId,
            int lieuId,
            Integer capacite,
            Integer postesBenevoles) {
    }

    public record Publication(Boolean publie) {
    }

    public record Moderation(String decision) {
    }

    public record Reservation(int evenementId, int quantite) {
    }

    public record Paiement(String statut) {
    }

    public record Scan(String code, Integer evenementId) {
    }

    public record Mission(Integer evenementId, String titre, String description, String lieu, String avantage,
                          String icone, Integer quota, String statut) {
    }

    public record Candidature(String etablissement, List<String> competences, String disponibilite) {
    }

    public record CandidatureMaj(String statut, Integer missionId) {
    }

    public record AdminUtilisateur(String role, String statut, Boolean organisateurVerifie) {
    }

    public record Categorie(String nom) {
    }

    public record Lieu(String nom, String adresse, String ville, Double latitude, Double longitude, String region) {
    }

    public record Source(String nom, String url) {
    }
}
