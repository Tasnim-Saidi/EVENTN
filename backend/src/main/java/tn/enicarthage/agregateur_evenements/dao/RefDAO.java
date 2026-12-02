package tn.enicarthage.agregateur_evenements.dao;

import tn.enicarthage.agregateur_evenements.dto.Reponses;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.List;

/** Donnees de reference : categories, lieux, sources. */
public class RefDAO {

    private static Double dbl(ResultSet rs, String col) throws SQLException {
        double v = rs.getDouble(col);
        return rs.wasNull() ? null : v;
    }

    public static Reponses.Lieu lieu(ResultSet rs) throws SQLException {
        return new Reponses.Lieu(rs.getInt("id"), rs.getString("nom"), rs.getString("adresse"), rs.getString("ville"),
                dbl(rs, "latitude"), dbl(rs, "longitude"), rs.getString("region"));
    }

    // ---- categories
    public List<Reponses.Categorie> categories(Connection c) {
        return Sql.liste(c, "SELECT id, nom FROM categorie ORDER BY nom", rs -> new Reponses.Categorie(rs.getInt(1), rs.getString(2)));
    }

    public Reponses.Categorie categorie(Connection c, int id) {
        return Sql.un(c, "SELECT id, nom FROM categorie WHERE id = ?", rs -> new Reponses.Categorie(rs.getInt(1), rs.getString(2)), id);
    }

    public int creerCategorie(Connection c, String nom) {
        return Sql.insert(c, "INSERT INTO categorie (nom) VALUES (?)", nom);
    }

    public int majCategorie(Connection c, int id, String nom) {
        return Sql.maj(c, "UPDATE categorie SET nom = ? WHERE id = ?", nom, id);
    }

    public int supprimerCategorie(Connection c, int id) {
        return Sql.maj(c, "DELETE FROM categorie WHERE id = ?", id);
    }

    // ---- lieux
    public List<Reponses.Lieu> lieux(Connection c) {
        return Sql.liste(c, "SELECT id, nom, adresse, ville, latitude, longitude, region FROM lieu ORDER BY ville, nom", RefDAO::lieu);
    }

    public Reponses.Lieu lieu(Connection c, int id) {
        return Sql.un(c, "SELECT id, nom, adresse, ville, latitude, longitude, region FROM lieu WHERE id = ?", RefDAO::lieu, id);
    }

    public int creerLieu(Connection c, String nom, String adresse, String ville, Double lat, Double lon, String region) {
        return Sql.insert(c, "INSERT INTO lieu (nom, adresse, ville, latitude, longitude, region) VALUES (?,?,?,?,?,?)",
                nom, adresse, ville, lat, lon, region);
    }

    public int majLieu(Connection c, int id, String nom, String adresse, String ville, Double lat, Double lon, String region) {
        return Sql.maj(c, "UPDATE lieu SET nom=?, adresse=?, ville=?, latitude=?, longitude=?, region=? WHERE id=?",
                nom, adresse, ville, lat, lon, region, id);
    }

    public int supprimerLieu(Connection c, int id) {
        return Sql.maj(c, "DELETE FROM lieu WHERE id = ?", id);
    }

    // ---- sources
    public List<Reponses.Source> sources(Connection c) {
        return Sql.liste(c, "SELECT id, nom, url FROM source ORDER BY nom", rs -> new Reponses.Source(rs.getInt(1), rs.getString(2), rs.getString(3)));
    }

    public Reponses.Source source(Connection c, int id) {
        return Sql.un(c, "SELECT id, nom, url FROM source WHERE id = ?", rs -> new Reponses.Source(rs.getInt(1), rs.getString(2), rs.getString(3)), id);
    }

    public int creerSource(Connection c, String nom, String url) {
        return Sql.insert(c, "INSERT INTO source (nom, url) VALUES (?,?)", nom, url);
    }

    public int majSource(Connection c, int id, String nom, String url) {
        return Sql.maj(c, "UPDATE source SET nom = ?, url = ? WHERE id = ?", nom, url, id);
    }

    public int supprimerSource(Connection c, int id) {
        return Sql.maj(c, "DELETE FROM source WHERE id = ?", id);
    }

    public Integer sourceParDefaut(Connection c) {
        return Sql.un(c, "SELECT id FROM source ORDER BY (nom = 'EVENTN') DESC, id LIMIT 1", rs -> rs.getInt(1));
    }
}
