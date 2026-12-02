package tn.enicarthage.agregateur_evenements.config;

import tn.enicarthage.agregateur_evenements.dao.Sql;

import java.sql.Connection;
import java.time.LocalDateTime;

/**
 * Donnees d'exemple (vrais enregistrements MySQL, pas des tableaux dans le front).
 * Inseres UNIQUEMENT si la table evenement est vide et SEED_DEMO=true. Desactiver en production : SEED_DEMO=false.
 */
final class DemoSeeder {

    private DemoSeeder() {
    }

    private static LocalDateTime jour(int jours, int heure) {
        return LocalDateTime.now().plusDays(jours).withHour(heure).withMinute(0).withSecond(0).withNano(0);
    }

    static void semer(Connection c) {
        if (Sql.nombre(c, "SELECT COUNT(*) FROM evenement") > 0) {
            return;
        }
        Integer admin = Sql.un(c, "SELECT id FROM utilisateur WHERE role = 'ADMIN' ORDER BY id LIMIT 1", rs -> rs.getInt(1));
        int src = Sql.un(c, "SELECT id FROM source WHERE nom = 'EVENTN'", rs -> rs.getInt(1));

        Object[][] evs = {
                // titre, description, debut, fin, prix, categorie, lieu(nom), ville, capacite, postes
                {"Carthage Rising Electronic Festival", "Une nuit electronique dans l'amphitheatre romain de Carthage, du coucher du soleil jusqu'a l'aube.", jour(9, 20), jour(10, 4), 45, "Festival", "Amphitheatre Romain", "Carthage", 2500, 20},
                {"Tunis AI Summit & Hackathon", "Grand rassemblement autour de l'intelligence artificielle appliquee, de la robotique et de l'innovation.", jour(4, 9), jour(5, 18), 35, "Conference", "Palais des Congres", "Tunis", 500, 20},
                {"Sousse Beach Hackathon", "24h de code face a la mer, ouvert aux etudiants de toutes les ecoles.", jour(16, 9), jour(16, 21), 0, "Hackathon", "Port El Kantaoui", "Sousse", 500, 10},
                {"Hammamet Sunset Sessions", "DJ sets et live sur la plage de Yasmine Hammamet.", jour(21, 19), jour(22, 3), 35, "Concert", "Yasmine Hammamet", "Hammamet", 2000, 0},
                {"Marathon de Carthage", "Un parcours de 10 km entre le port punique et les thermes d'Antonin.", jour(28, 8), jour(28, 13), 15, "Sport", "Amphitheatre Romain", "Carthage", 3000, 15},
                {"Salon Sfax Tech & Industrie", "Exposants, demos et rencontres B2B autour de l'industrie 4.0.", jour(33, 10), jour(33, 18), 10, "Salon", "Parc des Expositions", "Sfax", 1600, 0},
                {"Nuits Bleues de Sidi Bou Said", "Soiree solidaire et ecologique dans le village bleu et blanc.", jour(12, 18), jour(12, 23), 0, "Volontariat", "Village de Sidi Bou Said", "Sidi Bou Said", 500, 15},
                {"Dunes Electroniques", "Musique electronique au coeur de l'oasis de Tozeur.", jour(40, 21), jour(41, 5), 60, "Festival", "Oasis de Tozeur", "Tozeur", 2000, 0},
                {"Djerba Culture & Fest", "Festival de culture et d'artisanat sur l'ile de Djerba.", jour(47, 17), jour(48, 0), 20, "Culture", "Houmt Souk", "Djerba", 1200, 0},
        };
        for (Object[] e : evs) {
            int cat = Sql.un(c, "SELECT id FROM categorie WHERE nom = ?", rs -> rs.getInt(1), e[5]);
            int lieu = Sql.un(c, "SELECT id FROM lieu WHERE nom = ? AND ville = ?", rs -> rs.getInt(1), e[6], e[7]);
            int id = Sql.insert(c, "INSERT INTO evenement (titre, description, date_debut, date_fin, prix, source_id, categorie_id, "
                            + "lieu_id, organisateur_id, capacite, postes_benevoles, publie, moderation) VALUES (?,?,?,?,?,?,?,?,?,?,?,1,'APPROUVE')",
                    e[0], e[1], e[2], e[3], e[4], src, cat, lieu, admin, e[8], e[9]);
            if (admin != null && (int) e[9] > 0) {
                Sql.maj(c, "INSERT INTO mission (evenement_id, titre, description, lieu, avantage, icone, quota) VALUES (?,?,?,?,?,?,?)",
                        id, "Coordination Accueil & Scan QR Code", "Accueil du public et controle des billets.",
                        "Hall d'Entree & Vestiaires", "Badge delivre via SMS/Email", "qr_code_2", Math.min(12, (int) e[9]));
                Sql.maj(c, "INSERT INTO mission (evenement_id, titre, description, lieu, avantage, icone, quota) VALUES (?,?,?,?,?,?,?)",
                        id, "Gestion Eco-Responsable & Tri", "Tri des dechets et sensibilisation.",
                        "Esplanade & Plage", "Kits ecologiques fournis", "recycling", 15);
            }
        }
        System.out.println("[init] Donnees d'exemple inserees (" + evs.length + " evenements). SEED_DEMO=false pour desactiver.");
    }
}
