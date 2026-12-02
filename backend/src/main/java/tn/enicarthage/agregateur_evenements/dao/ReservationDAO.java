package tn.enicarthage.agregateur_evenements.dao;

import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.util.QrSigner;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class ReservationDAO {

    private static final String SELECT = """
            SELECT r.*, e.titre AS ev_titre, e.date_debut AS ev_debut, e.date_fin AS ev_fin,
                   l.nom AS l_nom, l.ville AS l_ville,
                   b.code AS b_code, b.statut AS b_statut, b.quantite AS b_qte, b.scanne_le AS b_scan,
                   u.nom AS u_nom, u.email AS u_email
            FROM reservation r
            JOIN evenement e ON e.id = r.evenement_id
            JOIN lieu l ON l.id = e.lieu_id
            JOIN utilisateur u ON u.id = r.utilisateur_id
            LEFT JOIN billet b ON b.reservation_id = r.id
            """;

    private static Reponses.Reservation mapper(ResultSet rs, boolean avecUtilisateur) throws SQLException {
        String code = rs.getString("b_code");
        Reponses.BilletInfo billet = code == null ? null
                : new Reponses.BilletInfo(code, QrSigner.contenu(code), rs.getString("b_statut"), rs.getInt("b_qte"), Sql.date(rs, "b_scan"));
        return new Reponses.Reservation(rs.getInt("id"), rs.getInt("evenement_id"), rs.getString("ev_titre"),
                Sql.date(rs, "ev_debut"), Sql.date(rs, "ev_fin"), rs.getString("l_nom") + ", " + rs.getString("l_ville"),
                rs.getInt("quantite"), rs.getDouble("prix_unitaire"), rs.getDouble("montant_total"),
                rs.getString("statut"), rs.getString("statut_paiement"), Sql.date(rs, "created_at"), billet,
                avecUtilisateur ? rs.getInt("utilisateur_id") : null,
                avecUtilisateur ? rs.getString("u_nom") : null,
                avecUtilisateur ? rs.getString("u_email") : null);
    }

    public int creer(Connection c, int userId, int evenementId, int quantite, double prixUnitaire, double total, String paiement) {
        return Sql.insert(c, "INSERT INTO reservation (utilisateur_id, evenement_id, quantite, prix_unitaire, montant_total, statut_paiement) "
                + "VALUES (?,?,?,?,?,?)", userId, evenementId, quantite, prixUnitaire, total, paiement);
    }

    public void creerBillet(Connection c, int reservationId, int evenementId, String code, int quantite) {
        Sql.maj(c, "INSERT INTO billet (reservation_id, evenement_id, code, quantite) VALUES (?,?,?,?)",
                reservationId, evenementId, code, quantite);
    }

    public long placesReservees(Connection c, int evenementId) {
        return Sql.nombre(c, "SELECT COALESCE(SUM(quantite),0) FROM reservation WHERE evenement_id = ? AND statut = 'CONFIRMEE'", evenementId);
    }

    public long placesUtilisateur(Connection c, int userId, int evenementId) {
        return Sql.nombre(c, "SELECT COALESCE(SUM(quantite),0) FROM reservation WHERE utilisateur_id = ? AND evenement_id = ? AND statut = 'CONFIRMEE'",
                userId, evenementId);
    }

    public Reponses.Reservation trouver(Connection c, int id, boolean avecUtilisateur) {
        return Sql.un(c, SELECT + " WHERE r.id = ?", rs -> mapper(rs, avecUtilisateur), id);
    }

    public Integer proprietaireEvenement(Connection c, int reservationId) {
        return Sql.un(c, "SELECT e.organisateur_id FROM reservation r JOIN evenement e ON e.id = r.evenement_id WHERE r.id = ?",
                rs -> rs.getObject(1) == null ? -1 : rs.getInt(1), reservationId);
    }

    public Integer utilisateurDe(Connection c, int reservationId) {
        return Sql.un(c, "SELECT utilisateur_id FROM reservation WHERE id = ?", rs -> rs.getInt(1), reservationId);
    }

    public List<Reponses.Reservation> listerUtilisateur(Connection c, int userId) {
        return Sql.liste(c, SELECT + " WHERE r.utilisateur_id = ? ORDER BY r.created_at DESC, r.id DESC",
                rs -> mapper(rs, false), userId);
    }

    public List<Reponses.Reservation> listerEvenement(Connection c, int evenementId) {
        return Sql.liste(c, SELECT + " WHERE r.evenement_id = ? ORDER BY r.created_at DESC, r.id DESC",
                rs -> mapper(rs, true), evenementId);
    }

    public Reponses.Page<Reponses.Reservation> pageAdmin(Connection c, String statut, int page, int taille) {
        List<Object> p = new ArrayList<>();
        String w = "";
        if (statut != null && !statut.isBlank()) {
            w = " WHERE r.statut = ?";
            p.add(statut.toUpperCase());
        }
        long total = Sql.nombre(c, "SELECT COUNT(*) FROM reservation r" + w, p.toArray());
        p.add(taille);
        p.add((page - 1) * taille);
        List<Reponses.Reservation> l = Sql.liste(c, SELECT + w + " ORDER BY r.created_at DESC, r.id DESC LIMIT ? OFFSET ?",
                rs -> mapper(rs, true), p.toArray());
        return new Reponses.Page<>(l, page, taille, total, (int) Math.max(1, Math.ceil(total / (double) taille)));
    }

    /** Annule la reservation et invalide son billet. */
    public void annuler(Connection c, int id) {
        Sql.maj(c, "UPDATE reservation SET statut = 'ANNULEE', annulee_le = NOW() WHERE id = ?", id);
        Sql.maj(c, "UPDATE billet SET statut = 'ANNULE' WHERE reservation_id = ?", id);
    }

    public void majPaiement(Connection c, int id, String statut) {
        Sql.maj(c, "UPDATE reservation SET statut_paiement = ? WHERE id = ?", statut, id);
    }

    public long compterConfirmeesEvenement(Connection c, int evenementId) {
        return Sql.nombre(c, "SELECT COUNT(*) FROM reservation WHERE evenement_id = ? AND statut = 'CONFIRMEE'", evenementId);
    }
}
