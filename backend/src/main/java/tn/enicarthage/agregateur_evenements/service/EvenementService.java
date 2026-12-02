package tn.enicarthage.agregateur_evenements.service;

import tn.enicarthage.agregateur_evenements.dao.EvenementDAO;
import tn.enicarthage.agregateur_evenements.dao.RefDAO;
import tn.enicarthage.agregateur_evenements.dao.ReservationDAO;
import tn.enicarthage.agregateur_evenements.dao.Sql;
import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.exception.ConflictException;
import tn.enicarthage.agregateur_evenements.exception.ForbiddenException;
import tn.enicarthage.agregateur_evenements.exception.ResourceNotFoundException;
import tn.enicarthage.agregateur_evenements.model.Utilisateur;
import tn.enicarthage.agregateur_evenements.util.Valid;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.Set;

public class EvenementService {

    private final EvenementDAO dao = new EvenementDAO();
    private final RefDAO refs = new RefDAO();
    private final ReservationDAO reservations = new ReservationDAO();

    // ------------------------------------------------------------------ lecture
    /** Catalogue public : evenements publies ET approuves, avec recherche / filtres / tri / pagination. */
    public Reponses.Page<Reponses.Evenement> lister(Map<String, String> q) {
        return Sql.avec(c -> dao.lister(c, filtre(q, null, true)));
    }

    public Reponses.Page<Reponses.Evenement> listerOrganisateur(Utilisateur u, Map<String, String> q) {
        return Sql.avec(c -> dao.lister(c, filtre(q, u.id(), false)));
    }

    public Reponses.Page<Reponses.Evenement> listerAdmin(Map<String, String> q) {
        return Sql.avec(c -> dao.lister(c, filtre(q, null, false)));
    }

    /** Un evenement non visible (brouillon, rejete) n'est consultable que par son organisateur ou un admin. */
    public Reponses.Evenement obtenir(int id, Utilisateur viewer) {
        return Sql.avec(c -> {
            Reponses.Evenement e = dao.trouverParId(c, id);
            if (e == null) {
                throw new ResourceNotFoundException("Evenement introuvable : id=" + id);
            }
            boolean visible = e.publie() && "APPROUVE".equals(e.moderation());
            boolean proprietaire = viewer != null && (viewer.estAdmin() || (e.organisateurId() != null && e.organisateurId() == viewer.id()));
            if (!visible && !proprietaire) {
                throw new ResourceNotFoundException("Evenement introuvable : id=" + id);
            }
            return e;
        });
    }

    // ------------------------------------------------------------------ ecriture
    public Reponses.Evenement creer(Utilisateur u, Requetes.Evenement r) {
        valider(r, true);
        return Sql.transaction(c -> {
            int source = r.sourceId() != null && r.sourceId() > 0 ? r.sourceId() : sourceParDefaut(c);
            int id = dao.creer(c, r, source, u.id(), capacite(r), postes(r), "APPROUVE");
            return dao.trouverParId(c, id);
        });
    }

    public Reponses.Evenement modifier(Utilisateur u, int id, Requetes.Evenement r) {
        valider(r, false);
        return Sql.transaction(c -> {
            Reponses.Evenement e = dao.verrouiller(c, id);
            proprietaire(u, e);
            int cap = capacite(r);
            if (cap < e.placesReservees()) {
                throw new ConflictException("La capacite ne peut pas etre inferieure aux " + e.placesReservees() + " places deja reservees.");
            }
            int source = r.sourceId() != null && r.sourceId() > 0 ? r.sourceId() : e.sourceId();
            dao.modifier(c, id, r, source, cap, postes(r));
            return dao.trouverParId(c, id);
        });
    }

    public void supprimer(Utilisateur u, int id) {
        Sql.transaction(c -> {
            Reponses.Evenement e = dao.verrouiller(c, id);
            proprietaire(u, e);
            if (reservations.compterConfirmeesEvenement(c, id) > 0) {
                throw new ConflictException("Des reservations existent pour cet evenement : depubliez-le plutot que de le supprimer.");
            }
            dao.supprimer(c, id);
            return null;
        });
    }

    public Reponses.Evenement publier(Utilisateur u, int id, boolean publie) {
        return Sql.transaction(c -> {
            Reponses.Evenement e = dao.verrouiller(c, id);
            proprietaire(u, e);
            dao.majPublication(c, id, publie);
            return dao.trouverParId(c, id);
        });
    }

    /** Moderation (admin) : decision APPROUVE ou REJETE. */
    public Reponses.Evenement moderer(int id, String decision) {
        String d = decision == null ? "" : decision.trim().toUpperCase();
        if (!Set.of("APPROUVE", "REJETE", "EN_ATTENTE").contains(d)) {
            throw new IllegalArgumentException("decision doit valoir APPROUVE, REJETE ou EN_ATTENTE.");
        }
        return Sql.transaction(c -> {
            if (dao.trouverParId(c, id) == null) {
                throw new ResourceNotFoundException("Evenement introuvable : id=" + id);
            }
            dao.majModeration(c, id, d);
            return dao.trouverParId(c, id);
        });
    }

    // ------------------------------------------------------------------ utilitaires
    static void proprietaire(Utilisateur u, Reponses.Evenement e) {
        if (e == null) {
            throw new ResourceNotFoundException("Evenement introuvable.");
        }
        boolean ok = u.estAdmin() || (e.organisateurId() != null && e.organisateurId() == u.id());
        if (!ok) {
            throw new ForbiddenException("Cet evenement ne vous appartient pas.");
        }
    }

    private int sourceParDefaut(java.sql.Connection c) {
        Integer s = refs.sourceParDefaut(c);
        if (s == null) {
            throw new IllegalStateException("Aucune source configuree.");
        }
        return s;
    }

    private int capacite(Requetes.Evenement r) {
        int cap = r.capacite() == null ? 500 : r.capacite();
        if (cap < 1 || cap > 1_000_000) {
            throw new IllegalArgumentException("La capacite doit etre comprise entre 1 et 1 000 000.");
        }
        return cap;
    }

    private int postes(Requetes.Evenement r) {
        int p = r.postesBenevoles() == null ? 0 : r.postesBenevoles();
        if (p < 0 || p > 100_000) {
            throw new IllegalArgumentException("Le nombre de postes benevoles est invalide.");
        }
        return p;
    }

    private void valider(Requetes.Evenement r, boolean creation) {
        if (r == null) {
            throw new IllegalArgumentException("Donnees manquantes.");
        }
        Valid.texte(r.titre(), "Le titre", 1, 200);
        Valid.texteOptionnel(r.description(), "La description", 10_000);
        if (r.dateDebut() == null) {
            throw new IllegalArgumentException("La date de debut est obligatoire.");
        }
        if (creation && r.dateDebut().isBefore(LocalDateTime.now().minusHours(1))) {
            throw new IllegalArgumentException("La date de debut doit etre dans le futur.");
        }
        if (r.dateFin() != null && r.dateFin().isBefore(r.dateDebut())) {
            throw new IllegalArgumentException("La date de fin doit etre apres la date de debut.");
        }
        if (r.prix() < 0 || r.prix() > 100_000 || Double.isNaN(r.prix())) {
            throw new IllegalArgumentException("Le prix doit etre compris entre 0 et 100 000.");
        }
        if (r.lienExterne() != null && r.lienExterne().length() > 255) {
            throw new IllegalArgumentException("Le lien externe est trop long (255 caracteres max).");
        }
        Valid.url(r.lienExterne(), "Le lien externe");
        Valid.url(r.imageUrl(), "L'image");
        if (r.categorieId() <= 0 || r.lieuId() <= 0) {
            throw new IllegalArgumentException("categorieId et lieuId sont obligatoires.");
        }
    }

    private static Integer entier(String v, String nom) {
        if (v == null || v.isBlank()) {
            return null;
        }
        try {
            return Integer.parseInt(v.trim());
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(nom + " invalide.");
        }
    }

    private static Double decimal(String v, String nom) {
        if (v == null || v.isBlank()) {
            return null;
        }
        try {
            return Double.parseDouble(v.trim());
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(nom + " invalide.");
        }
    }

    private static LocalDateTime date(String v, String nom, boolean finDeJour) {
        if (v == null || v.isBlank()) {
            return null;
        }
        try {
            if (v.length() == 10) {
                LocalDate d = LocalDate.parse(v);
                return finDeJour ? d.atTime(23, 59, 59) : d.atStartOfDay();
            }
            return LocalDateTime.parse(v);
        } catch (Exception e) {
            throw new IllegalArgumentException(nom + " invalide (format AAAA-MM-JJ ou AAAA-MM-JJTHH:mm).");
        }
    }

    /**
     * Parametres de requete : q, categorieId, lieuId, ville, region, prixMin, prixMax, gratuit, depuis, jusqua,
     * aVenir, tri (date|-date|prix|-prix|titre|recent|popularite), page, taille, + (listes privees) publie, moderation.
     */
    private EvenementDAO.Filtre filtre(Map<String, String> q, Integer organisateurId, boolean publicSeulement) {
        int page = Math.max(1, entier(q.get("page"), "page") == null ? 1 : entier(q.get("page"), "page"));
        int taille = entier(q.get("taille"), "taille") == null ? 20 : entier(q.get("taille"), "taille");
        taille = Math.max(1, Math.min(200, taille));
        String gratuit = q.get("gratuit");
        String publie = q.get("publie");
        String moderation = q.get("moderation");
        if (moderation != null && !moderation.isBlank()) {
            moderation = moderation.toUpperCase();
            if (!Set.of("APPROUVE", "REJETE", "EN_ATTENTE").contains(moderation)) {
                throw new IllegalArgumentException("moderation invalide.");
            }
        } else {
            moderation = null;
        }
        return new EvenementDAO.Filtre(q.get("q"), entier(q.get("categorieId"), "categorieId"), entier(q.get("lieuId"), "lieuId"),
                q.get("ville"), q.get("region"), decimal(q.get("prixMin"), "prixMin"), decimal(q.get("prixMax"), "prixMax"),
                gratuit == null || gratuit.isBlank() ? null : Boolean.parseBoolean(gratuit),
                date(q.get("depuis"), "depuis", false), date(q.get("jusqua"), "jusqua", true),
                Boolean.parseBoolean(q.getOrDefault("aVenir", "false")), organisateurId, publicSeulement,
                publicSeulement ? null : moderation, publicSeulement || publie == null || publie.isBlank() ? null : Boolean.parseBoolean(publie),
                q.get("tri"), page, taille);
    }
}
