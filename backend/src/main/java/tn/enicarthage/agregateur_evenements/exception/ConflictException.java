package tn.enicarthage.agregateur_evenements.exception;

/** Conflit d'etat metier : doublon, capacite atteinte... (HTTP 409). */
public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
