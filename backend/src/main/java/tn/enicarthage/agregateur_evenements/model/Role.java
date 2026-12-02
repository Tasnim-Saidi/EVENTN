package tn.enicarthage.agregateur_evenements.model;

public enum Role {
    USER, ORGANIZER, ADMIN;

    public static Role de(String v) {
        try {
            return Role.valueOf(v == null ? "" : v.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Role invalide : " + v + " (USER, ORGANIZER ou ADMIN).");
        }
    }
}
