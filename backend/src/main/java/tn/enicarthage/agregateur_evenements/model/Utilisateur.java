package tn.enicarthage.agregateur_evenements.model;

import java.time.LocalDateTime;

/** Ligne complete de la table utilisateur (contient le hash : ne JAMAIS serialiser en JSON). */
public record Utilisateur(
        int id,
        String nom,
        String email,
        String motDePasse,
        Role role,
        String statut,
        boolean emailVerifie,
        String organisation,
        boolean organisateurVerifie,
        LocalDateTime createdAt) {

    public boolean actif() {
        return "ACTIF".equals(statut);
    }

    public boolean estAdmin() {
        return role == Role.ADMIN;
    }

    public boolean peutOrganiser() {
        return role == Role.ORGANIZER || role == Role.ADMIN;
    }
}
