package tn.enicarthage.agregateur_evenements.service;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import tn.enicarthage.agregateur_evenements.config.AppConfig;
import tn.enicarthage.agregateur_evenements.dao.BilletDAO;
import tn.enicarthage.agregateur_evenements.dao.EvenementDAO;
import tn.enicarthage.agregateur_evenements.dao.ReservationDAO;
import tn.enicarthage.agregateur_evenements.dao.Sql;
import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.exception.ConflictException;
import tn.enicarthage.agregateur_evenements.exception.ForbiddenException;
import tn.enicarthage.agregateur_evenements.exception.ResourceNotFoundException;
import tn.enicarthage.agregateur_evenements.model.Utilisateur;
import tn.enicarthage.agregateur_evenements.util.QrSigner;
import tn.enicarthage.agregateur_evenements.util.RateLimiter;
import tn.enicarthage.agregateur_evenements.util.TokenUtil;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Objects;
import java.util.Set;

public class ReservationService {

    private final ReservationDAO reservations = new ReservationDAO();
    private final EvenementDAO evenements = new EvenementDAO();
    private final BilletDAO billets = new BilletDAO();

    // ------------------------------------------------------------------ reservation
    /**
     * Cree une reservation + son billet unique dans UNE transaction. La ligne de l'evenement est verrouillee
     * (SELECT ... FOR UPDATE) : deux reservations simultanees ne peuvent pas depasser la capacite.
     */
    public Reponses.Reservation reserver(Utilisateur u, Requetes.Reservation r) {
        if (r == null || r.evenementId() <= 0) {
            throw new IllegalArgumentException("evenementId est obligatoire.");
        }
        int max = AppConfig.MAX_PLACES_PAR_UTILISATEUR;
        if (r.quantite() < 1 || r.quantite() > max) {
            throw new IllegalArgumentException("La quantite doit etre comprise entre 1 et " + max + ".");
        }
        if (AppConfig.EXIGER_EMAIL_VERIFIE && !u.emailVerifie()) {
            throw new ForbiddenException("Confirmez votre adresse e-mail avant de reserver.");
        }
        RateLimiter.verifier("reserver:" + u.id(), 20, 60);

        return Sql.transaction(c -> {
            Reponses.Evenement e = evenements.verrouiller(c, r.evenementId());
            if (e == null || !e.publie() || !"APPROUVE".equals(e.moderation())) {
                throw new ResourceNotFoundException("Evenement introuvable : id=" + r.evenementId());
            }
            LocalDateTime fin = e.dateFin() != null ? e.dateFin() : e.dateDebut().plusHours(6);
            if (fin.isBefore(LocalDateTime.now())) {
                throw new ConflictException("Cet evenement est termine.");
            }
            long restantes = e.capacite() - reservations.placesReservees(c, e.id());
            if (r.quantite() > restantes) {
                throw new ConflictException(restantes <= 0 ? "Cet evenement est complet."
                        : "Plus assez de places disponibles (restantes : " + restantes + ").");
            }
            long deja = reservations.placesUtilisateur(c, u.id(), e.id());
            if (deja + r.quantite() > max) {
                throw new ConflictException("Limite de " + max + " places par personne et par evenement (vous en avez deja " + deja + ").");
            }
            double total = Math.round(e.prix() * r.quantite() * 100.0) / 100.0;
            String paiement = e.prix() <= 0 ? "GRATUIT" : "EN_ATTENTE"; // pas de passerelle de paiement configuree
            int id = reservations.creer(c, u.id(), e.id(), r.quantite(), e.prix(), total, paiement);
            for (int essai = 0; ; essai++) {
                try {
                    reservations.creerBillet(c, id, e.id(), TokenUtil.codeBillet(), r.quantite());
                    break;
                } catch (ConflictException collision) {
                    if (essai >= 5) {
                        throw collision;
                    }
                }
            }
            return reservations.trouver(c, id, false);
        });
    }

    public List<Reponses.Reservation> mesReservations(Utilisateur u) {
        return Sql.avec(c -> reservations.listerUtilisateur(c, u.id()));
    }

    public Reponses.Reservation obtenir(Utilisateur u, int id) {
        return Sql.avec(c -> {
            Reponses.Reservation r = reservations.trouver(c, id, true);
            if (r == null) {
                throw new ResourceNotFoundException("Reservation introuvable.");
            }
            Integer proprio = reservations.proprietaireEvenement(c, id);
            boolean ok = u.estAdmin() || r.utilisateurId() == u.id() || (proprio != null && proprio == u.id());
            if (!ok) {
                throw new ResourceNotFoundException("Reservation introuvable.");
            }
            return r;
        });
    }

    public void annuler(Utilisateur u, int id) {
        Sql.transaction(c -> {
            Reponses.Reservation r = reservations.trouver(c, id, true);
            if (r == null || (!u.estAdmin() && r.utilisateurId() != u.id())) {
                throw new ResourceNotFoundException("Reservation introuvable.");
            }
            if (!"CONFIRMEE".equals(r.statut())) {
                throw new ConflictException("Cette reservation est deja annulee.");
            }
            if (r.billet() != null && "SCANNE".equals(r.billet().statut())) {
                throw new ConflictException("Ce billet a deja ete utilise : annulation impossible.");
            }
            if (!u.estAdmin() && r.evenementDebut().isBefore(LocalDateTime.now())) {
                throw new ConflictException("L'evenement a deja commence : annulation impossible.");
            }
            reservations.annuler(c, id);
            return null;
        });
    }

    /** Reservations d'un evenement : organisateur proprietaire ou admin. */
    public List<Reponses.Reservation> reservationsEvenement(Utilisateur u, int evenementId) {
        return Sql.avec(c -> {
            EvenementService.proprietaire(u, evenements.trouverParId(c, evenementId));
            return reservations.listerEvenement(c, evenementId);
        });
    }

    public Reponses.Page<Reponses.Reservation> pageAdmin(String statut, int page, int taille) {
        return Sql.avec(c -> reservations.pageAdmin(c, statut, Math.max(1, page), Math.max(1, Math.min(200, taille))));
    }

    /** Marque une reservation comme payee (encaissement sur place) : organisateur proprietaire ou admin. */
    public Reponses.Reservation majPaiement(Utilisateur u, int id, Requetes.Paiement r) {
        String s = r == null || r.statut() == null ? "" : r.statut().trim().toUpperCase();
        if (!Set.of("PAYE", "EN_ATTENTE").contains(s)) {
            throw new IllegalArgumentException("statut doit valoir PAYE ou EN_ATTENTE.");
        }
        return Sql.transaction(c -> {
            Reponses.Reservation res = reservations.trouver(c, id, true);
            Integer proprio = reservations.proprietaireEvenement(c, id);
            if (res == null) {
                throw new ResourceNotFoundException("Reservation introuvable.");
            }
            if (!u.estAdmin() && (proprio == null || proprio != u.id())) {
                throw new ForbiddenException("Cette reservation ne concerne pas vos evenements.");
            }
            if ("GRATUIT".equals(res.statutPaiement()) || !"CONFIRMEE".equals(res.statut())) {
                throw new ConflictException("Le paiement de cette reservation ne peut pas etre modifie.");
            }
            reservations.majPaiement(c, id, s);
            return reservations.trouver(c, id, true);
        });
    }

    // ------------------------------------------------------------------ controle d'acces (scan QR)
    /**
     * Valide un billet. Accepte le contenu signe du QR ("TN-XXXX.signature", ou le JSON de l'ancien format)
     * ou le code saisi a la main. Un billet n'est accepte qu'une seule fois : le passage VALIDE -> SCANNE est
     * atomique et protege par un verrou de ligne.
     */
    public Reponses.Scan scanner(Utilisateur u, Requetes.Scan r) {
        if (r == null || r.code() == null || r.code().isBlank()) {
            throw new IllegalArgumentException("Le code du billet est obligatoire.");
        }
        RateLimiter.verifier("scan:" + u.id(), 120, 60);
        String saisie = r.code().trim();
        if (saisie.length() > 500) {
            throw new IllegalArgumentException("Code trop long.");
        }

        String extrait = saisie;
        if (saisie.startsWith("{")) {
            try {
                JsonObject o = JsonParser.parseString(saisie).getAsJsonObject();
                extrait = o.has("qr") ? o.get("qr").getAsString() : o.has("code") ? o.get("code").getAsString() : "";
            } catch (Exception ex) {
                extrait = "";
            }
        }
        final String contenu = extrait.trim();

        return Sql.transaction(c -> {
            String code;
            if (contenu.contains(".")) {
                code = QrSigner.verifier(contenu);
                if (code == null) {
                    billets.journaliser(c, null, null, saisie, "INVALIDE", "QR code falsifie ou invalide.", u.id());
                    return refus("INVALIDE", "QR code falsifie ou invalide.", saisie, null);
                }
            } else {
                code = contenu.toUpperCase();
            }
            if (!code.matches("TN-[0-9A-F]{12}")) {
                billets.journaliser(c, null, null, saisie, "INCONNU", "Code de billet invalide.", u.id());
                return refus("INCONNU", "Code de billet invalide.", saisie, null);
            }

            boolean existe = billets.verrouillerParCode(c, code);
            BilletDAO.Detail b = existe ? billets.parCode(c, code) : null;
            boolean autorise = b != null && (u.estAdmin() || Objects.equals(b.organisateurId(), u.id()));
            if (!autorise) {
                // meme reponse pour "inexistant" et "autre organisateur" : aucune fuite d'information
                billets.journaliser(c, null, null, code, "INCONNU", "Aucun billet ne correspond a ce code pour vos evenements.", u.id());
                return refus("INCONNU", "Aucun billet ne correspond a ce code pour vos evenements.", code, null);
            }
            if (r.evenementId() != null && r.evenementId() != b.evenementId()) {
                return rejeter(c, b, code, u, "AUTRE_EVENEMENT", "Ce billet est valable pour un autre evenement : " + b.evenementTitre() + ".");
            }
            if ("ANNULE".equals(b.statut()) || !"CONFIRMEE".equals(b.statutReservation())) {
                return rejeter(c, b, code, u, "ANNULE", "Billet annule : reservation annulee.");
            }
            if ("SCANNE".equals(b.statut())) {
                String heure = b.scanneLe() == null ? "" : " a " + b.scanneLe().format(DateTimeFormatter.ofPattern("HH:mm:ss"));
                return rejeter(c, b, code, u, "DOUBLON", "Billet deja scanne" + heure + ". Tentative de doublon bloquee.");
            }
            LocalDateTime fin = b.fin() != null ? b.fin() : b.debut().plusDays(1);
            if (LocalDateTime.now().isAfter(fin.plusHours(6))) {
                return rejeter(c, b, code, u, "TERMINE", "L'evenement est termine : billet expire.");
            }
            if (!billets.marquerScanne(c, b.id(), u.id())) {
                return rejeter(c, b, code, u, "DOUBLON", "Billet deja scanne. Tentative de doublon bloquee.");
            }
            billets.journaliser(c, b.id(), b.evenementId(), code, "OK", "Entree validee.", u.id());
            return new Reponses.Scan(true, "OK", "Billet valide : " + b.evenementTitre(), code, b.quantite(),
                    b.evenementTitre(), b.titulaire(), LocalDateTime.now());
        });
    }

    private Reponses.Scan rejeter(java.sql.Connection c, BilletDAO.Detail b, String code, Utilisateur u, String resultat, String message) {
        billets.journaliser(c, b.id(), b.evenementId(), code, resultat, message, u.id());
        return new Reponses.Scan(false, resultat, message, code, b.quantite(), b.evenementTitre(), b.titulaire(), LocalDateTime.now());
    }

    private Reponses.Scan refus(String resultat, String message, String code, String titre) {
        return new Reponses.Scan(false, resultat, message, code, 0, titre, null, LocalDateTime.now());
    }

    public List<Reponses.ScanLog> scansRecents(Utilisateur u, int limite) {
        return Sql.avec(c -> billets.recents(c, u.estAdmin() ? null : u.id(), Math.max(1, Math.min(100, limite))));
    }
}
