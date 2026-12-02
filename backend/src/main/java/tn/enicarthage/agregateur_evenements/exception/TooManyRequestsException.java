package tn.enicarthage.agregateur_evenements.exception;

/** Limite de debit depassee (HTTP 429). */
public class TooManyRequestsException extends RuntimeException {
    public TooManyRequestsException(String message) {
        super(message);
    }
}
