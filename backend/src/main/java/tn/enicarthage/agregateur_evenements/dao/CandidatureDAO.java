package tn.enicarthage.agregateur_evenements.dao;

import com.google.gson.reflect.TypeToken;
import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.util.Json;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

public class CandidatureDAO {

    private static final String SELECT = """
            SELECT c.*, m.titre AS m_titre, m.evenement_id AS m_event, e.titre AS ev_titre, u.nom AS u_nom, u.email AS u_email
            FROM candidature c
            JOIN mission m ON m.id = c.mission_id
            JOIN evenement e ON e.id = m.evenement_id
            JOIN utilisateur u ON u.id = c.utilisateur_id
            """;

    private static Reponses.Candidature mapper(ResultSet rs) throws SQLException {
        String json = rs.getString("competences");
        List<String> comp = json == null || json.isBlank() ? List.of()
                : Json.GSON.fromJson(json, new TypeToken<List<String>>() { }.getType());
        return new Reponses.Candidature(rs.getInt("id"), rs.getInt("mission_id"), rs.getString("m_titre"), rs.getInt("m_event"),
                rs.getString("ev_titre"), rs.getInt("utilisateur_id"), rs.getString("u_nom"), rs.getString("u_email"),
                rs.getString("etablissement"), comp, rs.getString("disponibilite"), rs.getString("statut"),
                Sql.date(rs, "created_at"));
    }

    public Reponses.Candidature trouver(Connection c, int id) {
        return Sql.un(c, SELECT + " WHERE c.id = ?", CandidatureDAO::mapper, id);
    }

    public Integer missionDe(Connection c, int candidatureId) {
        return Sql.un(c, "SELECT mission_id FROM candidature WHERE id = ?", rs -> rs.getInt(1), candidatureId);
    }

    public Integer utilisateurDe(Connection c, int candidatureId) {
        return Sql.un(c, "SELECT utilisateur_id FROM candidature WHERE id = ?", rs -> rs.getInt(1), candidatureId);
    }

    public boolean existe(Connection c, int missionId, int userId) {
        return Sql.nombre(c, "SELECT COUNT(*) FROM candidature WHERE mission_id = ? AND utilisateur_id = ?", missionId, userId) > 0;
    }

    public long accepteesPour(Connection c, int missionId) {
        return Sql.nombre(c, "SELECT COUNT(*) FROM candidature WHERE mission_id = ? AND statut = 'ACCEPTEE'", missionId);
    }

    public int creer(Connection c, int missionId, int userId, String etablissement, List<String> competences, String dispo) {
        return Sql.insert(c, "INSERT INTO candidature (mission_id, utilisateur_id, etablissement, competences, disponibilite) VALUES (?,?,?,?,?)",
                missionId, userId, etablissement, Json.GSON.toJson(competences), dispo);
    }

    public void majStatut(Connection c, int id, String statut) {
        Sql.maj(c, "UPDATE candidature SET statut = ? WHERE id = ?", statut, id);
    }

    public void majMission(Connection c, int id, int missionId) {
        Sql.maj(c, "UPDATE candidature SET mission_id = ? WHERE id = ?", missionId, id);
    }

    public void supprimer(Connection c, int id) {
        Sql.maj(c, "DELETE FROM candidature WHERE id = ?", id);
    }

    public List<Reponses.Candidature> listerUtilisateur(Connection c, int userId) {
        return Sql.liste(c, SELECT + " WHERE c.utilisateur_id = ? ORDER BY c.created_at DESC, c.id DESC", CandidatureDAO::mapper, userId);
    }

    /** Candidatures recues pour les missions de l'organisateur (admin : toutes si organisateurId est null). */
    public List<Reponses.Candidature> listerOrganisateur(Connection c, Integer organisateurId, String statut) {
        StringBuilder w = new StringBuilder(" WHERE 1=1");
        List<Object> p = new ArrayList<>();
        if (organisateurId != null) {
            w.append(" AND e.organisateur_id = ?");
            p.add(organisateurId);
        }
        if (statut != null && !statut.isBlank()) {
            w.append(" AND c.statut = ?");
            p.add(statut);
        }
        return Sql.liste(c, SELECT + w + " ORDER BY c.created_at DESC, c.id DESC", CandidatureDAO::mapper, p.toArray());
    }
}
