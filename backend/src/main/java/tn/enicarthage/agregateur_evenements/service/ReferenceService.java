package tn.enicarthage.agregateur_evenements.service;

import tn.enicarthage.agregateur_evenements.dao.RefDAO;
import tn.enicarthage.agregateur_evenements.dao.Sql;
import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.exception.ResourceNotFoundException;
import tn.enicarthage.agregateur_evenements.util.Valid;

import java.util.List;

/** Categories, lieux (avec coordonnees GPS pour la carte) et sources. */
public class ReferenceService {

    private final RefDAO dao = new RefDAO();

    public List<Reponses.Categorie> categories() {
        return Sql.avec(dao::categories);
    }

    public List<Reponses.Lieu> lieux() {
        return Sql.avec(dao::lieux);
    }

    public List<Reponses.Source> sources() {
        return Sql.avec(dao::sources);
    }

    // ---- categories
    public Reponses.Categorie creerCategorie(Requetes.Categorie r) {
        String nom = Valid.texte(r == null ? null : r.nom(), "Le nom", 1, 100);
        return Sql.transaction(c -> dao.categorie(c, dao.creerCategorie(c, nom)));
    }

    public Reponses.Categorie majCategorie(int id, Requetes.Categorie r) {
        String nom = Valid.texte(r == null ? null : r.nom(), "Le nom", 1, 100);
        return Sql.transaction(c -> {
            existe(dao.categorie(c, id) != null, "Categorie");
            dao.majCategorie(c, id, nom);
            return dao.categorie(c, id);
        });
    }

    public void supprimerCategorie(int id) {
        Sql.transaction(c -> {
            existe(dao.categorie(c, id) != null, "Categorie");
            dao.supprimerCategorie(c, id); // 409 si des evenements l'utilisent
            return null;
        });
    }

    // ---- lieux
    public Reponses.Lieu creerLieu(Requetes.Lieu r) {
        Requetes.Lieu v = validerLieu(r);
        return Sql.transaction(c -> dao.lieu(c, dao.creerLieu(c, v.nom(), v.adresse(), v.ville(), v.latitude(), v.longitude(), v.region())));
    }

    public Reponses.Lieu majLieu(int id, Requetes.Lieu r) {
        Requetes.Lieu v = validerLieu(r);
        return Sql.transaction(c -> {
            existe(dao.lieu(c, id) != null, "Lieu");
            dao.majLieu(c, id, v.nom(), v.adresse(), v.ville(), v.latitude(), v.longitude(), v.region());
            return dao.lieu(c, id);
        });
    }

    public void supprimerLieu(int id) {
        Sql.transaction(c -> {
            existe(dao.lieu(c, id) != null, "Lieu");
            dao.supprimerLieu(c, id);
            return null;
        });
    }

    // ---- sources
    public Reponses.Source creerSource(Requetes.Source r) {
        String nom = Valid.texte(r == null ? null : r.nom(), "Le nom", 1, 100);
        String url = Valid.url(r.url(), "L'URL");
        return Sql.transaction(c -> dao.source(c, dao.creerSource(c, nom, url)));
    }

    public Reponses.Source majSource(int id, Requetes.Source r) {
        String nom = Valid.texte(r == null ? null : r.nom(), "Le nom", 1, 100);
        String url = Valid.url(r.url(), "L'URL");
        return Sql.transaction(c -> {
            existe(dao.source(c, id) != null, "Source");
            dao.majSource(c, id, nom, url);
            return dao.source(c, id);
        });
    }

    public void supprimerSource(int id) {
        Sql.transaction(c -> {
            existe(dao.source(c, id) != null, "Source");
            dao.supprimerSource(c, id);
            return null;
        });
    }

    private static void existe(boolean ok, String quoi) {
        if (!ok) {
            throw new ResourceNotFoundException(quoi + " introuvable.");
        }
    }

    private Requetes.Lieu validerLieu(Requetes.Lieu r) {
        if (r == null) {
            throw new IllegalArgumentException("Donnees manquantes.");
        }
        String nom = Valid.texte(r.nom(), "Le nom", 1, 150);
        String ville = Valid.texte(r.ville(), "La ville", 1, 100);
        String adresse = Valid.texteOptionnel(r.adresse(), "L'adresse", 255);
        Double lat = r.latitude();
        Double lon = r.longitude();
        if ((lat == null) != (lon == null)) {
            throw new IllegalArgumentException("Latitude et longitude vont ensemble.");
        }
        if (lat != null && (lat < -90 || lat > 90 || lon < -180 || lon > 180)) {
            throw new IllegalArgumentException("Coordonnees GPS invalides.");
        }
        String region = r.region() == null || r.region().isBlank() ? deriverRegion(lat, lon) : r.region().trim().toLowerCase();
        if (region != null && !region.matches("[a-z-]{2,30}")) {
            throw new IllegalArgumentException("Region invalide (lettres minuscules et tirets).");
        }
        return new Requetes.Lieu(nom, adresse, ville, lat, lon, region);
    }

    /** Region approximative d'apres les coordonnees (utilisee par les filtres de la carte). */
    static String deriverRegion(Double lat, Double lon) {
        if (lat == null || lon == null) {
            return null;
        }
        if (lat < 34.5) {
            return "sud";
        }
        if (lat >= 36.6 && lon >= 10.0 && lon <= 10.5) {
            return "grand-tunis";
        }
        if (lat >= 36.0 && lon > 10.5) {
            return "cap-bon";
        }
        if (lat >= 36.6) {
            return "nord";
        }
        return "sahel";
    }
}
