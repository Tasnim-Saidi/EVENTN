package tn.enicarthage.agregateur_evenements.exception;

/** Utilisateur authentifie mais non autorise (HTTP 403). */
public class ForbiddenException extends RuntimeException {
    public ForbiddenException(String message) {
        super(message);
    }
}
