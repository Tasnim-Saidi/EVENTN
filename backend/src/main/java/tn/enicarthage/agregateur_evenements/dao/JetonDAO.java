package tn.enicarthage.agregateur_evenements.dao;

import java.sql.Connection;
import java.time.LocalDateTime;

/** Jetons a usage unique : reinitialisation de mot de passe (RESET_MDP) et verification d'e-mail (VERIF_EMAIL). */
public class JetonDAO {

    public void creer(Connection c, int utilisateurId, String type, String hash, LocalDateTime expiration) {
        // un seul jeton actif par type et par utilisateur
        Sql.maj(c, "DELETE FROM jeton_securite WHERE utilisateur_id = ? AND type = ?", utilisateurId, type);
        Sql.maj(c, "INSERT INTO jeton_securite (utilisateur_id, type, token_hash, expires_at) VALUES (?,?,?,?)",
                utilisateurId, type, hash, expiration);
    }

    /** Consomme le jeton (usage unique). Retourne l'id utilisateur ou null si invalide / expire / deja utilise. */
    public Integer consommer(Connection c, String type, String hash) {
        Integer userId = Sql.un(c, "SELECT utilisateur_id FROM jeton_securite WHERE type = ? AND token_hash = ? "
                + "AND utilise_le IS NULL AND expires_at > NOW()", rs -> rs.getInt(1), type, hash);
        if (userId == null) {
            return null;
        }
        int n = Sql.maj(c, "UPDATE jeton_securite SET utilise_le = NOW() WHERE type = ? AND token_hash = ? AND utilise_le IS NULL",
                type, hash);
        return n == 1 ? userId : null;
    }
}
