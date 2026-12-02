package tn.enicarthage.agregateur_evenements.dao;

import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.dto.Requetes;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class MissionDAO {

    private static final String SELECT = """
            SELECT m.*, e.titre AS ev_titre, e.organisateur_id AS ev_org,
                   (SELECT COUNT(*) FROM candidature c WHERE c.mission_id = m.id AND c.statut = 'ACCEPTEE') AS inscrits,
                   (SELECT COUNT(*) FROM candidature c WHERE c.mission_id = m.id AND c.statut = 'EN_ATTENTE') AS attente,
                   mc.id AS mc_id, mc.statut AS mc_statut
            FROM mission m
            JOIN evenement e ON e.id = m.evenement_id
            LEFT JOIN candidature mc ON mc.mission_id = m.id AND mc.utilisateur_id = ?
            """;

    private static Reponses.Mission mapper(ResultSet rs) throws SQLException {
        int quota = rs.getInt("quota");
        long inscrits = rs.getLong("inscrits");
        return new Reponses.Mission(rs.getInt("id"), rs.getInt("evenement_id"), rs.getString("ev_titre"), rs.getString("titre"),
                rs.getString("description"), rs.getString("lieu"), rs.getString("avantage"), rs.getString("icone"), quota,
                inscrits, rs.getLong("attente"), Math.max(0, quota - inscrits), rs.getString("statut"),
                Sql.date(rs, "created_at"), rs.getObject("mc_id") == null ? null : rs.getInt("mc_id"), rs.getString("mc_statut"));
    }

    public Reponses.Mission trouver(Connection c, int id, int viewerId) {
        return Sql.un(c, SELECT + " WHERE m.id = ?", MissionDAO::mapper, viewerId, id);
    }

    /** Proprietaire (organisateur de l'evenement) d'une mission : -1 si l'evenement n'a pas d'organisateur, null si inconnue. */
    public Integer proprietaire(Connection c, int missionId) {
        return Sql.un(c, "SELECT e.organisateur_id FROM mission m JOIN evenement e ON e.id = m.evenement_id WHERE m.id = ?",
                rs -> rs.getObject(1) == null ? -1 : rs.getInt(1), missionId);
    }

    public Reponses.Mission verrouiller(Connection c, int id) {
        Sql.un(c, "SELECT id FROM mission WHERE id = ? FOR UPDATE", rs -> rs.getInt(1), id);
        return trouver(c, id, 0);
    }

    /** Missions visibles : publiques (evenement publie) ou celles d'un organisateur. */
    public List<Reponses.Mission> lister(Connection c, int viewerId, Integer evenementId, Integer organisateurId,
                                         boolean publicSeulement, boolean ouvertesSeulement) {
        StringBuilder w = new StringBuilder(" WHERE 1=1");
        List<Object> p = new ArrayList<>();
        p.add(viewerId);
        if (evenementId != null) {
            w.append(" AND m.evenement_id = ?");
            p.add(evenementId);
        }
        if (organisateurId != null) {
            w.append(" AND e.organisateur_id = ?");
            p.add(organisateurId);
        }
        if (publicSeulement) {
            w.append(" AND e.publie = 1 AND e.moderation = 'APPROUVE' AND COALESCE(e.date_fin, e.date_debut) >= NOW()");
        }
        if (ouvertesSeulement) {
            w.append(" AND m.statut = 'OUVERTE'");
        }
        return Sql.liste(c, SELECT + w + " ORDER BY e.date_debut, m.id", MissionDAO::mapper, p.toArray());
    }

    public int creer(Connection c, Requetes.Mission r, int quota, String icone) {
        return Sql.insert(c, "INSERT INTO mission (evenement_id, titre, description, lieu, avantage, icone, quota) VALUES (?,?,?,?,?,?,?)",
                r.evenementId(), r.titre().trim(), r.description(), r.lieu(), r.avantage(), icone, quota);
    }

    public void modifier(Connection c, int id, Requetes.Mission r, int quota, String icone, String statut) {
        Sql.maj(c, "UPDATE mission SET titre=?, description=?, lieu=?, avantage=?, icone=?, quota=?, statut=? WHERE id=?",
                r.titre().trim(), r.description(), r.lieu(), r.avantage(), icone, quota, statut, id);
    }

    public void supprimer(Connection c, int id) {
        Sql.maj(c, "DELETE FROM mission WHERE id = ?", id);
    }
}
