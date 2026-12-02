package tn.enicarthage.agregateur_evenements.dao;

import java.sql.Connection;
import java.time.LocalDateTime;

/** Sessions : seul le hash SHA-256 du token est stocke ; chaque session expire. */
public class SessionTokenDAO {

    public void creer(Connection c, int utilisateurId, String tokenHash, LocalDateTime expiration) {
        Sql.maj(c, "INSERT INTO session_token (utilisateur_id, token, expires_at) VALUES (?,?,?)",
                utilisateurId, tokenHash, expiration);
    }

    /** Id de l'utilisateur proprietaire d'une session non expiree, sinon null. */
    public Integer trouverUtilisateurId(Connection c, String tokenHash) {
        return Sql.un(c, "SELECT utilisateur_id FROM session_token WHERE token = ? AND expires_at > NOW()",
                rs -> rs.getInt(1), tokenHash);
    }

    public void supprimer(Connection c, String tokenHash) {
        Sql.maj(c, "DELETE FROM session_token WHERE token = ?", tokenHash);
    }

    public void supprimerParUtilisateur(Connection c, int utilisateurId) {
        Sql.maj(c, "DELETE FROM session_token WHERE utilisateur_id = ?", utilisateurId);
    }

    public void purgerExpirees(Connection c) {
        Sql.maj(c, "DELETE FROM session_token WHERE expires_at < NOW()");
    }
}
