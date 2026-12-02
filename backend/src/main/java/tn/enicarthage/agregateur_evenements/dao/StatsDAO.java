package tn.enicarthage.agregateur_evenements.dao;

import java.sql.Connection;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Agregats SQL des tableaux de bord (tout est calcule en base, jamais cote client). */
public class StatsDAO {

    private static Map<String, Object> ligne(Object... kv) {
        Map<String, Object> m = new LinkedHashMap<>();
        for (int i = 0; i < kv.length; i += 2) {
            m.put((String) kv[i], kv[i + 1]);
        }
        return m;
    }

    // ------------------------------------------------------------------ public (accueil)
    public Map<String, Object> publiques(Connection c) {
        String visible = " e.publie = 1 AND e.moderation = 'APPROUVE' ";
        return ligne(
                "villes", Sql.nombre(c, "SELECT COUNT(DISTINCT l.ville) FROM evenement e JOIN lieu l ON l.id = e.lieu_id WHERE" + visible),
                "evenements", Sql.nombre(c, "SELECT COUNT(*) FROM evenement e WHERE" + visible),
                "ajoutes", Sql.nombre(c, "SELECT COUNT(*) FROM evenement e WHERE" + visible + "AND e.created_at > ?", LocalDateTime.now().minusDays(7)),
                "billets", Sql.nombre(c, "SELECT COALESCE(SUM(quantite),0) FROM reservation WHERE statut = 'CONFIRMEE'"),
                "benevoles", Sql.nombre(c, "SELECT COUNT(DISTINCT utilisateur_id) FROM candidature WHERE statut = 'ACCEPTEE'"));
    }

    // ------------------------------------------------------------------ organisateur
    public Map<String, Object> organisateur(Connection c, int org) {
        LocalDateTime maintenant = LocalDateTime.now();
        String resEv = " FROM reservation r JOIN evenement e ON e.id = r.evenement_id WHERE e.organisateur_id = ? AND r.statut = 'CONFIRMEE'";
        double rev30 = Sql.decimal(c, "SELECT COALESCE(SUM(r.montant_total),0)" + resEv + " AND r.created_at >= ?", org, maintenant.minusDays(30));
        double revPrec = Sql.decimal(c, "SELECT COALESCE(SUM(r.montant_total),0)" + resEv + " AND r.created_at >= ? AND r.created_at < ?",
                org, maintenant.minusDays(60), maintenant.minusDays(30));
        Double evolution = revPrec > 0 ? Math.round((rev30 - revPrec) / revPrec * 1000) / 10.0 : null;

        Map<String, Object> benevoles = ligne(
                "missions", Sql.nombre(c, "SELECT COUNT(*) FROM mission m JOIN evenement e ON e.id = m.evenement_id WHERE e.organisateur_id = ?", org),
                "postes", Sql.nombre(c, "SELECT COALESCE(SUM(m.quota),0) FROM mission m JOIN evenement e ON e.id = m.evenement_id WHERE e.organisateur_id = ?", org),
                "acceptes", candidatures(c, org, "ACCEPTEE"),
                "enAttente", candidatures(c, org, "EN_ATTENTE"),
                "refuses", candidatures(c, org, "REFUSEE"));

        List<Map<String, Object>> repartition = Sql.liste(c, "SELECT COALESCE(l.region, 'autres') AS region, SUM(r.quantite) AS billets "
                + "FROM reservation r JOIN evenement e ON e.id = r.evenement_id JOIN lieu l ON l.id = e.lieu_id "
                + "WHERE e.organisateur_id = ? AND r.statut = 'CONFIRMEE' GROUP BY COALESCE(l.region, 'autres') ORDER BY billets DESC",
                rs -> ligne("region", rs.getString(1), "billets", rs.getLong(2)), org);

        List<Map<String, Object>> performance = Sql.liste(c, """
                SELECT e.id, e.titre, e.date_debut, e.capacite,
                       (SELECT COUNT(*) FROM reservation r WHERE r.evenement_id = e.id AND r.statut = 'CONFIRMEE') AS nb_res,
                       (SELECT COALESCE(SUM(r.quantite),0) FROM reservation r WHERE r.evenement_id = e.id AND r.statut = 'CONFIRMEE') AS billets,
                       (SELECT COALESCE(SUM(r.montant_total),0) FROM reservation r WHERE r.evenement_id = e.id AND r.statut = 'CONFIRMEE') AS revenu,
                       (SELECT COALESCE(SUM(b.quantite),0) FROM billet b WHERE b.evenement_id = e.id AND b.statut = 'SCANNE') AS scannes
                FROM evenement e WHERE e.organisateur_id = ? ORDER BY e.date_debut DESC LIMIT 10""", rs -> {
            int cap = rs.getInt("capacite");
            long billets = rs.getLong("billets");
            return ligne("id", rs.getInt("id"), "titre", rs.getString("titre"), "dateDebut", Sql.date(rs, "date_debut"),
                    "capacite", cap, "reservations", rs.getLong("nb_res"), "billets", billets, "revenu", rs.getDouble("revenu"),
                    "scannes", rs.getLong("scannes"), "tauxRemplissage", cap == 0 ? 0 : Math.round(billets * 1000.0 / cap) / 10.0);
        }, org);

        return ligne(
                "evenementsTotal", Sql.nombre(c, "SELECT COUNT(*) FROM evenement WHERE organisateur_id = ?", org),
                "evenementsPublies", Sql.nombre(c, "SELECT COUNT(*) FROM evenement WHERE organisateur_id = ? AND publie = 1 AND moderation = 'APPROUVE'", org),
                "reservations", Sql.nombre(c, "SELECT COUNT(*)" + resEv, org),
                "billetsVendus", Sql.nombre(c, "SELECT COALESCE(SUM(r.quantite),0)" + resEv, org),
                "revenu", Sql.decimal(c, "SELECT COALESCE(SUM(r.montant_total),0)" + resEv, org),
                "revenuEncaisse", Sql.decimal(c, "SELECT COALESCE(SUM(r.montant_total),0)" + resEv + " AND r.statut_paiement = 'PAYE'", org),
                "revenu30j", rev30,
                "evolutionRevenuPct", evolution,
                "capaciteTotale", Sql.nombre(c, "SELECT COALESCE(SUM(capacite),0) FROM evenement WHERE organisateur_id = ? AND publie = 1 AND moderation = 'APPROUVE'", org),
                "placesRestantes", Sql.nombre(c, """
                        SELECT COALESCE(SUM(GREATEST(e.capacite - (SELECT COALESCE(SUM(r.quantite),0) FROM reservation r
                               WHERE r.evenement_id = e.id AND r.statut = 'CONFIRMEE'), 0)), 0)
                        FROM evenement e WHERE e.organisateur_id = ? AND e.publie = 1 AND e.moderation = 'APPROUVE'
                          AND COALESCE(e.date_fin, e.date_debut) >= ?""", org, maintenant),
                "scans", Sql.nombre(c, "SELECT COALESCE(SUM(b.quantite),0) FROM billet b JOIN evenement e ON e.id = b.evenement_id WHERE e.organisateur_id = ? AND b.statut = 'SCANNE'", org),
                "scansRejetes", Sql.nombre(c, "SELECT COUNT(*) FROM scan_billet s WHERE s.scanne_par = ? AND s.resultat <> 'OK'", org),
                "scansDerniereHeure", Sql.nombre(c, "SELECT COUNT(*) FROM scan_billet s WHERE s.scanne_par = ? AND s.resultat = 'OK' AND s.created_at >= ?", org, maintenant.minusHours(1)),
                "benevoles", benevoles,
                "repartition", repartition,
                "performance", performance);
    }

    private long candidatures(Connection c, int org, String statut) {
        return Sql.nombre(c, "SELECT COUNT(*) FROM candidature ca JOIN mission m ON m.id = ca.mission_id "
                + "JOIN evenement e ON e.id = m.evenement_id WHERE e.organisateur_id = ? AND ca.statut = ?", org, statut);
    }

    // ------------------------------------------------------------------ administrateur
    public Map<String, Object> admin(Connection c) {
        return ligne(
                "utilisateurs", ligne(
                        "total", Sql.nombre(c, "SELECT COUNT(*) FROM utilisateur"),
                        "users", Sql.nombre(c, "SELECT COUNT(*) FROM utilisateur WHERE role = 'USER'"),
                        "organisateurs", Sql.nombre(c, "SELECT COUNT(*) FROM utilisateur WHERE role = 'ORGANIZER'"),
                        "admins", Sql.nombre(c, "SELECT COUNT(*) FROM utilisateur WHERE role = 'ADMIN'"),
                        "suspendus", Sql.nombre(c, "SELECT COUNT(*) FROM utilisateur WHERE statut = 'SUSPENDU'")),
                "evenements", ligne(
                        "total", Sql.nombre(c, "SELECT COUNT(*) FROM evenement"),
                        "publies", Sql.nombre(c, "SELECT COUNT(*) FROM evenement WHERE publie = 1 AND moderation = 'APPROUVE'"),
                        "enAttente", Sql.nombre(c, "SELECT COUNT(*) FROM evenement WHERE moderation = 'EN_ATTENTE'"),
                        "rejetes", Sql.nombre(c, "SELECT COUNT(*) FROM evenement WHERE moderation = 'REJETE'")),
                "reservations", ligne(
                        "confirmees", Sql.nombre(c, "SELECT COUNT(*) FROM reservation WHERE statut = 'CONFIRMEE'"),
                        "annulees", Sql.nombre(c, "SELECT COUNT(*) FROM reservation WHERE statut = 'ANNULEE'"),
                        "places", Sql.nombre(c, "SELECT COALESCE(SUM(quantite),0) FROM reservation WHERE statut = 'CONFIRMEE'"),
                        "revenu", Sql.decimal(c, "SELECT COALESCE(SUM(montant_total),0) FROM reservation WHERE statut = 'CONFIRMEE'")),
                "scans", ligne(
                        "valides", Sql.nombre(c, "SELECT COUNT(*) FROM scan_billet WHERE resultat = 'OK'"),
                        "rejetes", Sql.nombre(c, "SELECT COUNT(*) FROM scan_billet WHERE resultat <> 'OK'")),
                "volontariat", ligne(
                        "missions", Sql.nombre(c, "SELECT COUNT(*) FROM mission"),
                        "candidaturesEnAttente", Sql.nombre(c, "SELECT COUNT(*) FROM candidature WHERE statut = 'EN_ATTENTE'"),
                        "candidaturesAcceptees", Sql.nombre(c, "SELECT COUNT(*) FROM candidature WHERE statut = 'ACCEPTEE'")),
                "categories", Sql.nombre(c, "SELECT COUNT(*) FROM categorie"),
                "lieux", Sql.nombre(c, "SELECT COUNT(*) FROM lieu"));
    }
}
