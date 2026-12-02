package tn.enicarthage.agregateur_evenements.dao;

import tn.enicarthage.agregateur_evenements.dto.Reponses;

import java.sql.Connection;
import java.time.LocalDateTime;
import java.util.List;

/** Billets (un par reservation) et journal des scans. */
public class BilletDAO {

    /** Billet avec le contexte necessaire a la validation. */
    public record Detail(int id, int evenementId, String statut, int quantite, LocalDateTime scanneLe,
                         String statutReservation, String evenementTitre, Integer organisateurId,
                         LocalDateTime debut, LocalDateTime fin, String titulaire) {
    }

    /** Verrouille la ligne du billet (empeche deux scans simultanes du meme billet). */
    public boolean verrouillerParCode(Connection c, String code) {
        return Sql.un(c, "SELECT id FROM billet WHERE code = ? FOR UPDATE", rs -> rs.getInt(1), code) != null;
    }

    public Detail parCode(Connection c, String code) {
        return Sql.un(c, """
                SELECT b.id, b.evenement_id, b.statut, b.quantite, b.scanne_le, r.statut AS r_statut,
                       e.titre, e.organisateur_id, e.date_debut, e.date_fin, u.nom
                FROM billet b
                JOIN reservation r ON r.id = b.reservation_id
                JOIN evenement e ON e.id = b.evenement_id
                JOIN utilisateur u ON u.id = r.utilisateur_id
                WHERE b.code = ?""", rs -> new Detail(rs.getInt(1), rs.getInt(2), rs.getString(3), rs.getInt(4),
                Sql.date(rs, "scanne_le"), rs.getString("r_statut"), rs.getString("titre"),
                rs.getObject("organisateur_id") == null ? null : rs.getInt("organisateur_id"),
                Sql.date(rs, "date_debut"), Sql.date(rs, "date_fin"), rs.getString("nom")), code);
    }

    /** Passage VALIDE -> SCANNE atomique. Retourne false si le billet n'etait plus valide. */
    public boolean marquerScanne(Connection c, int billetId, int scanneurId) {
        return Sql.maj(c, "UPDATE billet SET statut = 'SCANNE', scanne_le = ?, scanne_par = ? WHERE id = ? AND statut = 'VALIDE'",
                LocalDateTime.now(), scanneurId, billetId) == 1;
    }

    public void journaliser(Connection c, Integer billetId, Integer evenementId, String codeSaisi, String resultat,
                            String message, int scanneurId) {
        String code = codeSaisi.length() > 120 ? codeSaisi.substring(0, 120) : codeSaisi;
        Sql.maj(c, "INSERT INTO scan_billet (billet_id, evenement_id, code_saisi, resultat, message, scanne_par) VALUES (?,?,?,?,?,?)",
                billetId, evenementId, code, resultat, message, scanneurId);
    }

    /** Derniers scans des evenements de l'organisateur (admin : tous si organisateurId est null). */
    public List<Reponses.ScanLog> recents(Connection c, Integer organisateurId, int limite) {
        String filtre = organisateurId == null ? "" : " WHERE (e.organisateur_id = ? OR s.scanne_par = ?)";
        Object[] p = organisateurId == null ? new Object[]{limite} : new Object[]{organisateurId, organisateurId, limite};
        return Sql.liste(c, """
                SELECT s.id, s.resultat, s.message, s.code_saisi, b.quantite, e.titre, u.nom, s.created_at
                FROM scan_billet s
                LEFT JOIN billet b ON b.id = s.billet_id
                LEFT JOIN reservation r ON r.id = b.reservation_id
                LEFT JOIN utilisateur u ON u.id = r.utilisateur_id
                LEFT JOIN evenement e ON e.id = s.evenement_id""" + filtre + " ORDER BY s.created_at DESC, s.id DESC LIMIT ?",
                rs -> new Reponses.ScanLog(rs.getInt(1), rs.getString(2), rs.getString(3), rs.getString(4),
                        rs.getInt(5), rs.getString(6), rs.getString(7), Sql.date(rs, "created_at")), p);
    }
}
