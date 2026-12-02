package tn.enicarthage.agregateur_evenements.dao;

import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.dto.Requetes;

import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class EvenementDAO {

    /** Criteres de recherche. Les champs null sont ignores. */
    public record Filtre(String q, Integer categorieId, Integer lieuId, String ville, String region,
                         Double prixMin, Double prixMax, Boolean gratuit, LocalDateTime depuis, LocalDateTime jusqua,
                         boolean aVenir, Integer organisateurId, boolean visiblePublic, String moderation,
                         Boolean publie, String tri, int page, int taille) {
    }

    private static final String SELECT = """
            SELECT e.*, c.nom AS cat_nom, l.nom AS lieu_nom, l.adresse AS lieu_adresse, l.ville AS lieu_ville,
                   l.latitude AS lieu_lat, l.longitude AS lieu_lon, l.region AS lieu_region,
                   s.nom AS src_nom, s.url AS src_url, u.nom AS org_nom,
                   (SELECT COALESCE(SUM(r.quantite),0) FROM reservation r WHERE r.evenement_id = e.id AND r.statut = 'CONFIRMEE') AS reservees,
                   (SELECT COALESCE(SUM(b.quantite),0) FROM billet b WHERE b.evenement_id = e.id AND b.statut = 'SCANNE') AS scannees
            FROM evenement e
            JOIN categorie c ON c.id = e.categorie_id
            JOIN lieu l ON l.id = e.lieu_id
            JOIN source s ON s.id = e.source_id
            LEFT JOIN utilisateur u ON u.id = e.organisateur_id
            """;

    private static Double dbl(ResultSet rs, String col) throws SQLException {
        double v = rs.getDouble(col);
        return rs.wasNull() ? null : v;
    }

    static Reponses.Evenement mapper(ResultSet rs) throws SQLException {
        int capacite = rs.getInt("capacite");
        long reservees = rs.getLong("reservees");
        Integer orgId = rs.getObject("organisateur_id") == null ? null : rs.getInt("organisateur_id");
        return new Reponses.Evenement(
                rs.getInt("id"), rs.getString("titre"), rs.getString("description"),
                Sql.date(rs, "date_debut"), Sql.date(rs, "date_fin"), rs.getDouble("prix"),
                rs.getString("lien_externe"), rs.getString("image_url"),
                rs.getInt("source_id"), rs.getInt("categorie_id"), rs.getInt("lieu_id"),
                new Reponses.Categorie(rs.getInt("categorie_id"), rs.getString("cat_nom")),
                new Reponses.Lieu(rs.getInt("lieu_id"), rs.getString("lieu_nom"), rs.getString("lieu_adresse"),
                        rs.getString("lieu_ville"), dbl(rs, "lieu_lat"), dbl(rs, "lieu_lon"), rs.getString("lieu_region")),
                new Reponses.Source(rs.getInt("source_id"), rs.getString("src_nom"), rs.getString("src_url")),
                orgId, rs.getString("org_nom"), capacite, reservees, Math.max(0, capacite - reservees),
                rs.getLong("scannees"), rs.getInt("postes_benevoles"), rs.getBoolean("publie"), rs.getString("moderation"),
                Sql.date(rs, "created_at"), Sql.date(rs, "updated_at"));
    }

    public Reponses.Evenement trouverParId(Connection c, int id) {
        return Sql.un(c, SELECT + " WHERE e.id = ?", EvenementDAO::mapper, id);
    }

    public Reponses.Page<Reponses.Evenement> lister(Connection c, Filtre f) {
        List<Object> p = new ArrayList<>();
        StringBuilder w = new StringBuilder(" WHERE 1=1");
        if (f.visiblePublic()) {
            w.append(" AND e.publie = 1 AND e.moderation = 'APPROUVE'");
        }
        if (f.moderation() != null) {
            w.append(" AND e.moderation = ?");
            p.add(f.moderation());
        }
        if (f.publie() != null) {
            w.append(" AND e.publie = ?");
            p.add(f.publie());
        }
        if (f.organisateurId() != null) {
            w.append(" AND e.organisateur_id = ?");
            p.add(f.organisateurId());
        }
        if (f.q() != null && !f.q().isBlank()) {
            w.append(" AND (e.titre LIKE ? OR e.description LIKE ? OR l.nom LIKE ? OR l.ville LIKE ? OR c.nom LIKE ?)");
            String l = Sql.like(f.q().trim());
            for (int i = 0; i < 5; i++) {
                p.add(l);
            }
        }
        if (f.categorieId() != null) {
            w.append(" AND e.categorie_id = ?");
            p.add(f.categorieId());
        }
        if (f.lieuId() != null) {
            w.append(" AND e.lieu_id = ?");
            p.add(f.lieuId());
        }
        if (f.ville() != null && !f.ville().isBlank()) {
            w.append(" AND l.ville = ?");
            p.add(f.ville().trim());
        }
        if (f.region() != null && !f.region().isBlank()) {
            w.append(" AND l.region = ?");
            p.add(f.region().trim());
        }
        if (f.prixMin() != null) {
            w.append(" AND e.prix >= ?");
            p.add(f.prixMin());
        }
        if (f.prixMax() != null) {
            w.append(" AND e.prix <= ?");
            p.add(f.prixMax());
        }
        if (f.gratuit() != null) {
            w.append(f.gratuit() ? " AND e.prix = 0" : " AND e.prix > 0");
        }
        if (f.depuis() != null) {
            w.append(" AND e.date_debut >= ?");
            p.add(f.depuis());
        }
        if (f.jusqua() != null) {
            w.append(" AND e.date_debut <= ?");
            p.add(f.jusqua());
        }
        if (f.aVenir()) {
            w.append(" AND COALESCE(e.date_fin, e.date_debut) >= ?");
            p.add(LocalDateTime.now());
        }

        String from = " FROM evenement e JOIN categorie c ON c.id = e.categorie_id JOIN lieu l ON l.id = e.lieu_id" + w;
        long total = Sql.nombre(c, "SELECT COUNT(*)" + from, p.toArray());

        String ordre = switch (f.tri() == null ? "date" : f.tri()) {
            case "-date" -> "e.date_debut DESC";
            case "prix" -> "e.prix ASC, e.date_debut ASC";
            case "-prix" -> "e.prix DESC, e.date_debut ASC";
            case "titre" -> "e.titre ASC";
            case "recent" -> "e.created_at DESC";
            case "popularite" -> "reservees DESC, e.date_debut ASC";
            default -> "e.date_debut ASC";
        };
        List<Object> p2 = new ArrayList<>(p);
        p2.add(f.taille());
        p2.add((f.page() - 1) * f.taille());
        List<Reponses.Evenement> elements = Sql.liste(c, SELECT + w + " ORDER BY " + ordre + ", e.id LIMIT ? OFFSET ?",
                EvenementDAO::mapper, p2.toArray());
        int pages = (int) Math.max(1, Math.ceil(total / (double) f.taille()));
        return new Reponses.Page<>(elements, f.page(), f.taille(), total, pages);
    }

    public int creer(Connection c, Requetes.Evenement r, int sourceId, Integer organisateurId, int capacite, int postes,
                     String moderation) {
        return Sql.insert(c, "INSERT INTO evenement (titre, description, date_debut, date_fin, prix, lien_externe, image_url, "
                        + "source_id, categorie_id, lieu_id, organisateur_id, capacite, postes_benevoles, publie, moderation) "
                        + "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)",
                r.titre().trim(), r.description(), r.dateDebut(), r.dateFin(), r.prix(), r.lienExterne(), r.imageUrl(),
                sourceId, r.categorieId(), r.lieuId(), organisateurId, capacite, postes, moderation);
    }

    public void modifier(Connection c, int id, Requetes.Evenement r, int sourceId, int capacite, int postes) {
        Sql.maj(c, "UPDATE evenement SET titre=?, description=?, date_debut=?, date_fin=?, prix=?, lien_externe=?, image_url=?, "
                        + "source_id=?, categorie_id=?, lieu_id=?, capacite=?, postes_benevoles=? WHERE id=?",
                r.titre().trim(), r.description(), r.dateDebut(), r.dateFin(), r.prix(), r.lienExterne(), r.imageUrl(),
                sourceId, r.categorieId(), r.lieuId(), capacite, postes, id);
    }

    public void supprimer(Connection c, int id) {
        // Les reservations annulees (et leurs billets) n'ont plus d'interet une fois l'evenement supprime.
        Sql.maj(c, "DELETE FROM reservation WHERE evenement_id = ? AND statut = 'ANNULEE'", id);
        Sql.maj(c, "DELETE FROM evenement WHERE id = ?", id);
    }

    public void majPublication(Connection c, int id, boolean publie) {
        Sql.maj(c, "UPDATE evenement SET publie = ? WHERE id = ?", publie, id);
    }

    public void majModeration(Connection c, int id, String decision) {
        Sql.maj(c, "UPDATE evenement SET moderation = ? WHERE id = ?", decision, id);
    }

    /** Verrouille la ligne de l'evenement (controle de capacite sans survente). */
    public Reponses.Evenement verrouiller(Connection c, int id) {
        Sql.un(c, "SELECT id FROM evenement WHERE id = ? FOR UPDATE", rs -> rs.getInt(1), id);
        return trouverParId(c, id);
    }
}
