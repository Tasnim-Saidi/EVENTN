package tn.enicarthage.agregateur_evenements.config;

import tn.enicarthage.agregateur_evenements.dao.Sql;
import tn.enicarthage.agregateur_evenements.dao.UtilisateurDAO;
import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.model.Utilisateur;
import tn.enicarthage.agregateur_evenements.service.MissionService;
import tn.enicarthage.agregateur_evenements.service.ReservationService;
import tn.enicarthage.agregateur_evenements.util.MotDePasseUtil;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Cree (ou reinitialise) un compte de demonstration par role, avec un mot de passe fort genere a chaque execution,
 * et une activite realiste (evenements attribues, reservations, billets scannes, paiement, candidatures)
 * pour que chaque interface ait du contenu.
 *
 *   java -cp target/agregateur_evenements-1.0-SNAPSHOT.jar tn.enicarthage.agregateur_evenements.config.ComptesDemo
 *
 * Les identifiants sont ecrits UNIQUEMENT dans le fichier local COMPTES_DEMO.local.md (ignore par git), jamais
 * dans la console. Relancer la commande regenere les mots de passe (les anciens deviennent invalides).
 * Toute l'activite passe par les services metier : capacite, quotas et regles de scan sont respectes.
 */
public final class ComptesDemo {

    private ComptesDemo() {
    }

    private record Compte(String cle, String role, String nom, String email, String organisation, boolean verifie,
                          String accueil, String usage) {
    }

    private static final List<Compte> COMPTES = List.of(
            new Compte("admin", "ADMIN", "Administrateur EVENTN", "admin.demo@eventn.tn", "EVENTN Tunisie", true, "/admin",
                    "Utilisateurs, moderation, referentiels, suivi des reservations, statistiques plateforme"),
            new Compte("orga1", "ORGANIZER", "Club Robotique & Innovation ENICarthage", "organisateur@eventn.tn",
                    "Club Robotique & Innovation ENICarthage", true, "/espace-organisateur",
                    "Organisateur verifie : evenements tech / sport / volontariat, reservations, scans, benevoles"),
            new Compte("orga2", "ORGANIZER", "Carthage Events", "festival@eventn.tn", "Carthage Events", false, "/espace-organisateur",
                    "Second organisateur (non verifie) : festivals et concerts — montre l'isolation entre organisateurs"),
            new Compte("part", "USER", "Sarra Ben Ali", "participant@eventn.tn", null, false, "/decouvrir",
                    "Participante : billets (dont un deja scanne), candidature acceptee"),
            new Compte("benevole", "USER", "Youssef Trabelsi", "benevole@eventn.tn", null, false, "/decouvrir",
                    "Benevole : candidatures en attente, un billet")
    );

    // Organisateur proprietaire selon la categorie de l'evenement de demonstration
    private static final List<String> CATEGORIES_ORGA2 = List.of("Festival", "Concert", "Culture");

    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
    private static final SecureRandom ALEA = new SecureRandom();

    /** Mot de passe fort et lisible : 3 groupes de 4 caracteres (ex. Kx7m-Qp4t-Rz9w), lettre + chiffre garantis. */
    static String motDePasse() {
        while (true) {
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 12; i++) {
                if (i > 0 && i % 4 == 0) {
                    sb.append('-');
                }
                sb.append(ALPHABET.charAt(ALEA.nextInt(ALPHABET.length())));
            }
            String m = sb.toString();
            if (m.matches(".*[A-Z].*") && m.matches(".*[a-z].*") && m.matches(".*\\d.*")) {
                return m;
            }
        }
    }

    public static void main(String[] args) throws Exception {
        SchemaInitializer.initialiser();
        UtilisateurDAO dao = new UtilisateurDAO();
        Map<String, String> motsDePasse = new LinkedHashMap<>();
        Map<String, Utilisateur> u = new LinkedHashMap<>();

        // 1. comptes (crees ou reinitialises)
        for (Compte c : COMPTES) {
            String mdp = motDePasse();
            motsDePasse.put(c.cle(), mdp);
            String hash = MotDePasseUtil.hasher(mdp);
            int id = Sql.transaction(cx -> {
                Utilisateur existant = dao.trouverParEmail(cx, c.email());
                int uid = existant != null ? existant.id()
                        : Sql.insert(cx, "INSERT INTO utilisateur (nom, email, mot_de_passe) VALUES (?,?,?)", c.nom(), c.email(), hash);
                Sql.maj(cx, "UPDATE utilisateur SET nom=?, mot_de_passe=?, role=?, statut='ACTIF', email_verifie=1, organisation=?, "
                        + "organisateur_verifie=? WHERE id=?", c.nom(), hash, c.role(), c.organisation(), c.verifie(), uid);
                Sql.maj(cx, "DELETE FROM session_token WHERE utilisateur_id = ?", uid); // anciennes sessions invalides
                return uid;
            });
            u.put(c.cle(), Sql.avec(cx -> dao.trouverParId(cx, id)));
        }

        // 2. les evenements de demonstration (inseres par DemoSeeder) sont confies aux deux organisateurs
        List<String> titresDemo = List.of("Carthage Rising Electronic Festival", "Tunis AI Summit & Hackathon", "Sousse Beach Hackathon",
                "Hammamet Sunset Sessions", "Marathon de Carthage", "Salon Sfax Tech & Industrie", "Nuits Bleues de Sidi Bou Said",
                "Dunes Electroniques", "Djerba Culture & Fest");
        Sql.transaction(cx -> {
            for (String t : titresDemo) {
                String cat = Sql.un(cx, "SELECT c.nom FROM evenement e JOIN categorie c ON c.id = e.categorie_id WHERE e.titre = ? LIMIT 1",
                        rs -> rs.getString(1), t);
                if (cat == null) {
                    continue;
                }
                int org = CATEGORIES_ORGA2.contains(cat) ? u.get("orga2").id() : u.get("orga1").id();
                Sql.maj(cx, "UPDATE evenement SET organisateur_id = ? WHERE titre = ?", org, t);
            }
            return null;
        });

        // 3. activite de demonstration (une seule fois)
        boolean dejaFait = Sql.avec(cx -> Sql.nombre(cx, "SELECT COUNT(*) FROM reservation WHERE utilisateur_id = ?", u.get("part").id())) > 0;
        List<String> journal = new ArrayList<>();
        if (!dejaFait) {
            activite(u, journal);
        } else {
            journal.add("Activite deja presente : conservee telle quelle.");
        }

        Path fichier = ecrire(motsDePasse, journal);
        System.out.println("Comptes de demonstration prets (" + COMPTES.size() + " comptes).");
        System.out.println("Identifiants : " + fichier.toAbsolutePath() + "  (fichier local, ignore par git)");
        DatabaseConnection.fermer();
    }

    private static int evenement(String titre) {
        Integer id = Sql.avec(cx -> Sql.un(cx, "SELECT id FROM evenement WHERE titre = ? LIMIT 1", rs -> rs.getInt(1), titre));
        if (id == null) {
            throw new IllegalStateException("Evenement de demonstration introuvable : " + titre + " (base sans donnees d'exemple ?)");
        }
        return id;
    }

    private static void activite(Map<String, Utilisateur> u, List<String> journal) {
        ReservationService res = new ReservationService();
        MissionService mis = new MissionService();
        Utilisateur part = u.get("part"), benevole = u.get("benevole"), orga1 = u.get("orga1"), orga2 = u.get("orga2");

        // Reservations de la participante
        Reponses.Reservation aiSummit = res.reserver(part, new Requetes.Reservation(evenement("Tunis AI Summit & Hackathon"), 2));
        Reponses.Reservation sousse = res.reserver(part, new Requetes.Reservation(evenement("Sousse Beach Hackathon"), 1));
        res.reserver(part, new Requetes.Reservation(evenement("Carthage Rising Electronic Festival"), 2));
        res.reserver(benevole, new Requetes.Reservation(evenement("Marathon de Carthage"), 1));
        res.reserver(benevole, new Requetes.Reservation(evenement("Hammamet Sunset Sessions"), 3));
        journal.add("5 reservations (participante : 3, benevole : 2)");

        // Controle d'acces : un billet valide, puis une tentative de doublon (journal des scans)
        res.scanner(orga1, new Requetes.Scan(sousse.billet().qr(), null));
        res.scanner(orga1, new Requetes.Scan(sousse.billet().code(), null));
        journal.add("Billet « Sousse Beach Hackathon » scanne + tentative de doublon refusee");

        // Encaissement sur place
        res.majPaiement(orga1, aiSummit.id(), new Requetes.Paiement("PAYE"));
        journal.add("Paiement « Tunis AI Summit » marque comme recu");

        // Volontariat : candidatures sur les missions de l'organisateur 1
        List<Reponses.Mission> missions = mis.listerOrganisateur(orga1);
        if (missions.size() >= 2) {
            Reponses.Candidature c1 = mis.postuler(part, missions.get(0).id(),
                    new Requetes.Candidature("INSAT • 3e annee Genie Logiciel", List.of("Python", "Anglais", "Accueil"), "Weekend complet (24h)"));
            mis.postuler(benevole, missions.get(0).id(),
                    new Requetes.Candidature("ENICarthage • Mecatronique", List.of("Secourisme", "Gestion de foule"), "Samedi matin & dimanche"));
            mis.postuler(benevole, missions.get(1).id(),
                    new Requetes.Candidature("ENICarthage • Mecatronique", List.of("Tri selectif", "Photo"), "Samedi matin & dimanche"));
            mis.traiter(orga1, c1.id(), new Requetes.CandidatureMaj("ACCEPTEE", null));
            journal.add("3 candidatures (1 acceptee, 2 en attente)");
        }
        journal.add("Organisateurs : " + orga1.nom() + " (" + mis.listerOrganisateur(orga1).size() + " missions), " + orga2.nom());
    }

    private static Path ecrire(Map<String, String> mdp, List<String> journal) throws IOException {
        StringBuilder sb = new StringBuilder();
        sb.append("# Comptes de démonstration EVENTN — FICHIER LOCAL, NE PAS PARTAGER NI COMMITER\n\n");
        sb.append("Généré le ").append(LocalDateTime.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm")))
                .append(". Relancer `ComptesDemo` régénère tous les mots de passe.\n\n");
        sb.append("| Rôle | E-mail | Mot de passe | Page d'accueil | Ce que montre ce compte |\n|---|---|---|---|---|\n");
        for (Compte c : COMPTES) {
            sb.append("| ").append(c.role()).append(" | `").append(c.email()).append("` | `").append(mdp.get(c.cle()))
                    .append("` | `").append(c.accueil()).append("` | ").append(c.usage()).append(" |\n");
        }
        sb.append("\nApplication : http://localhost:5173/connexion\n\n## Activité créée\n\n");
        for (String l : journal) {
            sb.append("- ").append(l).append('\n');
        }
        Path p = Path.of("COMPTES_DEMO.local.md");
        Files.writeString(p, sb.toString(), StandardCharsets.UTF_8);
        return p;
    }
}
