package tn.enicarthage.agregateur_evenements.dao;

import tn.enicarthage.agregateur_evenements.model.Role;
import tn.enicarthage.agregateur_evenements.model.Utilisateur;

import java.sql.Connection;
import java.util.ArrayList;
import java.util.List;

public class UtilisateurDAO {

    private static final String BASE = "SELECT id, nom, email, mot_de_passe, role, statut, email_verifie, organisation, "
            + "organisateur_verifie, created_at FROM utilisateur ";

    private static Utilisateur mapper(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new Utilisateur(rs.getInt("id"), rs.getString("nom"), rs.getString("email"), rs.getString("mot_de_passe"),
                Role.de(rs.getString("role")), rs.getString("statut"), rs.getBoolean("email_verifie"),
                rs.getString("organisation"), rs.getBoolean("organisateur_verifie"), Sql.date(rs, "created_at"));
    }

    public Utilisateur trouverParEmail(Connection c, String email) {
        return Sql.un(c, BASE + "WHERE email = ?", UtilisateurDAO::mapper, email);
    }

    public Utilisateur trouverParId(Connection c, int id) {
        return Sql.un(c, BASE + "WHERE id = ?", UtilisateurDAO::mapper, id);
    }

    public int creer(Connection c, String nom, String email, String hash, Role role, String organisation) {
        return Sql.insert(c, "INSERT INTO utilisateur (nom, email, mot_de_passe, role, organisation) VALUES (?,?,?,?,?)",
                nom, email, hash, role.name(), organisation);
    }

    public void majMotDePasse(Connection c, int id, String hash) {
        Sql.maj(c, "UPDATE utilisateur SET mot_de_passe = ? WHERE id = ?", hash, id);
    }

    public void marquerEmailVerifie(Connection c, int id) {
        Sql.maj(c, "UPDATE utilisateur SET email_verifie = 1 WHERE id = ?", id);
    }

    public void majProfil(Connection c, int id, String nom, String organisation) {
        Sql.maj(c, "UPDATE utilisateur SET nom = ?, organisation = ? WHERE id = ?", nom, organisation, id);
    }

    public void majRole(Connection c, int id, Role role) {
        Sql.maj(c, "UPDATE utilisateur SET role = ? WHERE id = ?", role.name(), id);
    }

    public void majStatut(Connection c, int id, String statut) {
        Sql.maj(c, "UPDATE utilisateur SET statut = ? WHERE id = ?", statut, id);
    }

    public void majVerifie(Connection c, int id, boolean verifie) {
        Sql.maj(c, "UPDATE utilisateur SET organisateur_verifie = ? WHERE id = ?", verifie, id);
    }

    public void toucherConnexion(Connection c, int id) {
        Sql.maj(c, "UPDATE utilisateur SET derniere_connexion = NOW() WHERE id = ?", id);
    }

    public long compterAdminsActifs(Connection c) {
        return Sql.nombre(c, "SELECT COUNT(*) FROM utilisateur WHERE role = 'ADMIN' AND statut = 'ACTIF'");
    }

    private String filtres(String q, String role, String statut, List<Object> p) {
        StringBuilder w = new StringBuilder(" WHERE 1=1");
        if (q != null && !q.isBlank()) {
            w.append(" AND (nom LIKE ? OR email LIKE ? OR organisation LIKE ?)");
            String l = Sql.like(q.trim());
            p.add(l);
            p.add(l);
            p.add(l);
        }
        if (role != null && !role.isBlank()) {
            w.append(" AND role = ?");
            p.add(Role.de(role).name());
        }
        if (statut != null && !statut.isBlank()) {
            w.append(" AND statut = ?");
            p.add(statut.toUpperCase());
        }
        return w.toString();
    }

    public long compter(Connection c, String q, String role, String statut) {
        List<Object> p = new ArrayList<>();
        String w = filtres(q, role, statut, p);
        return Sql.nombre(c, "SELECT COUNT(*) FROM utilisateur" + w, p.toArray());
    }

    public List<Utilisateur> lister(Connection c, String q, String role, String statut, int limite, int decalage) {
        List<Object> p = new ArrayList<>();
        String w = filtres(q, role, statut, p);
        p.add(limite);
        p.add(decalage);
        return Sql.liste(c, BASE + w + " ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?", UtilisateurDAO::mapper, p.toArray());
    }
}
