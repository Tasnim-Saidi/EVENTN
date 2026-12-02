package tn.enicarthage.agregateur_evenements.config;

import tn.enicarthage.agregateur_evenements.dao.Sql;
import tn.enicarthage.agregateur_evenements.util.MotDePasseUtil;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.LocalDateTime;

/**
 * Creation / migration idempotente du schema : ne detruit jamais de donnees existantes.
 * Les tables d'origine (utilisateur, session_token, source, categorie, lieu, evenement) sont conservees
 * et completees ; les nouvelles tables sont creees si absentes.
 */
public final class SchemaInitializer {

    private SchemaInitializer() {
    }

    public static void initialiser() throws SQLException {
        try (Connection c = DriverManager.getConnection(DatabaseConnection.urlServeur(), AppConfig.DB_USER, AppConfig.DB_PASSWORD);
             Statement st = c.createStatement()) {
            st.executeUpdate("CREATE DATABASE IF NOT EXISTS `" + AppConfig.DB_NAME.replace("`", "``")
                    + "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        }
        try (Connection c = DatabaseConnection.getConnection()) {
            tablesDeBase(c);
            migrations(c);
            nouvellesTables(c);
            donneesDeReference(c);
            administrateur(c);
            if (AppConfig.SEED_DEMO) {
                DemoSeeder.semer(c);
            }
        }
    }

    // ------------------------------------------------------------------ tables d'origine
    private static void tablesDeBase(Connection c) {
        ddl(c, """
                CREATE TABLE IF NOT EXISTS utilisateur (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  nom VARCHAR(100) NOT NULL,
                  email VARCHAR(191) NOT NULL UNIQUE,
                  mot_de_passe VARCHAR(255) NOT NULL,
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB""");
        ddl(c, """
                CREATE TABLE IF NOT EXISTS session_token (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  utilisateur_id INT NOT NULL,
                  token VARCHAR(100) NOT NULL UNIQUE,
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  CONSTRAINT fk_token_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id) ON DELETE CASCADE
                ) ENGINE=InnoDB""");
        ddl(c, """
                CREATE TABLE IF NOT EXISTS source (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  nom VARCHAR(100) NOT NULL,
                  url VARCHAR(255),
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB""");
        ddl(c, """
                CREATE TABLE IF NOT EXISTS categorie (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  nom VARCHAR(100) NOT NULL UNIQUE,
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB""");
        ddl(c, """
                CREATE TABLE IF NOT EXISTS lieu (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  nom VARCHAR(150) NOT NULL,
                  adresse VARCHAR(255),
                  ville VARCHAR(100) NOT NULL,
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                ) ENGINE=InnoDB""");
        ddl(c, """
                CREATE TABLE IF NOT EXISTS evenement (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  titre VARCHAR(200) NOT NULL,
                  description TEXT,
                  date_debut DATETIME NOT NULL,
                  date_fin DATETIME,
                  prix DECIMAL(8,2) DEFAULT 0,
                  lien_externe VARCHAR(255),
                  source_id INT NOT NULL,
                  categorie_id INT NOT NULL,
                  lieu_id INT NOT NULL,
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  CONSTRAINT fk_evenement_source FOREIGN KEY (source_id) REFERENCES source(id) ON DELETE RESTRICT,
                  CONSTRAINT fk_evenement_categorie FOREIGN KEY (categorie_id) REFERENCES categorie(id) ON DELETE RESTRICT,
                  CONSTRAINT fk_evenement_lieu FOREIGN KEY (lieu_id) REFERENCES lieu(id) ON DELETE RESTRICT
                ) ENGINE=InnoDB""");
    }

    // ------------------------------------------------------------------ evolutions des tables existantes
    private static void migrations(Connection c) {
        colonne(c, "utilisateur", "role", "VARCHAR(20) NOT NULL DEFAULT 'USER'");
        colonne(c, "utilisateur", "statut", "VARCHAR(20) NOT NULL DEFAULT 'ACTIF'");
        colonne(c, "utilisateur", "email_verifie", "TINYINT(1) NOT NULL DEFAULT 0");
        colonne(c, "utilisateur", "organisation", "VARCHAR(150) NULL");
        colonne(c, "utilisateur", "organisateur_verifie", "TINYINT(1) NOT NULL DEFAULT 0");
        colonne(c, "utilisateur", "derniere_connexion", "DATETIME NULL");
        index(c, "utilisateur", "idx_utilisateur_role", "role");

        // Sessions : on stocke desormais le hash SHA-256 du token + une date d'expiration.
        if (colonne(c, "session_token", "expires_at", "DATETIME NULL")) {
            Sql.maj(c, "DELETE FROM session_token WHERE expires_at IS NULL"); // anciens tokens en clair : invalides
        }
        index(c, "session_token", "idx_session_user", "utilisateur_id");

        colonne(c, "lieu", "latitude", "DECIMAL(9,6) NULL");
        colonne(c, "lieu", "longitude", "DECIMAL(9,6) NULL");
        colonne(c, "lieu", "region", "VARCHAR(30) NULL");
        index(c, "lieu", "idx_lieu_ville", "ville");

        colonne(c, "evenement", "organisateur_id", "INT NULL");
        colonne(c, "evenement", "capacite", "INT NOT NULL DEFAULT 500");
        colonne(c, "evenement", "image_url", "VARCHAR(500) NULL");
        colonne(c, "evenement", "publie", "TINYINT(1) NOT NULL DEFAULT 1");
        colonne(c, "evenement", "moderation", "VARCHAR(20) NOT NULL DEFAULT 'APPROUVE'");
        colonne(c, "evenement", "postes_benevoles", "INT NOT NULL DEFAULT 0");
        if (!contrainteExiste(c, "evenement", "fk_evenement_organisateur")) {
            ddl(c, "ALTER TABLE evenement ADD CONSTRAINT fk_evenement_organisateur FOREIGN KEY (organisateur_id) "
                    + "REFERENCES utilisateur(id) ON DELETE SET NULL");
        }
        index(c, "evenement", "idx_evenement_date", "date_debut");
        index(c, "evenement", "idx_evenement_categorie", "categorie_id");
        index(c, "evenement", "idx_evenement_lieu", "lieu_id");
        index(c, "evenement", "idx_evenement_organisateur", "organisateur_id");
        index(c, "evenement", "idx_evenement_visible", "publie, moderation, date_debut");

        // Les anciennes cles etrangeres supprimaient les evenements en cascade : on passe en RESTRICT.
        for (String[] fk : new String[][]{{"fk_evenement_source", "source_id", "source"},
                {"fk_evenement_categorie", "categorie_id", "categorie"}, {"fk_evenement_lieu", "lieu_id", "lieu"}}) {
            if ("CASCADE".equals(regleSuppression(c, fk[0]))) {
                ddl(c, "ALTER TABLE evenement DROP FOREIGN KEY " + fk[0]);
                ddl(c, "ALTER TABLE evenement ADD CONSTRAINT " + fk[0] + " FOREIGN KEY (" + fk[1]
                        + ") REFERENCES " + fk[2] + "(id) ON DELETE RESTRICT");
            }
        }
    }

    // ------------------------------------------------------------------ nouvelles tables
    private static void nouvellesTables(Connection c) {
        ddl(c, """
                CREATE TABLE IF NOT EXISTS jeton_securite (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  utilisateur_id INT NOT NULL,
                  type VARCHAR(20) NOT NULL,
                  token_hash CHAR(64) NOT NULL UNIQUE,
                  expires_at DATETIME NOT NULL,
                  utilise_le DATETIME NULL,
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  INDEX idx_jeton_user_type (utilisateur_id, type),
                  CONSTRAINT fk_jeton_user FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id) ON DELETE CASCADE
                ) ENGINE=InnoDB""");
        ddl(c, """
                CREATE TABLE IF NOT EXISTS reservation (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  utilisateur_id INT NOT NULL,
                  evenement_id INT NOT NULL,
                  quantite INT NOT NULL,
                  prix_unitaire DECIMAL(8,2) NOT NULL DEFAULT 0,
                  montant_total DECIMAL(10,2) NOT NULL DEFAULT 0,
                  statut VARCHAR(20) NOT NULL DEFAULT 'CONFIRMEE',
                  statut_paiement VARCHAR(20) NOT NULL DEFAULT 'GRATUIT',
                  annulee_le DATETIME NULL,
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  INDEX idx_reservation_user (utilisateur_id, statut),
                  INDEX idx_reservation_event (evenement_id, statut),
                  CONSTRAINT fk_reservation_user FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id) ON DELETE RESTRICT,
                  CONSTRAINT fk_reservation_event FOREIGN KEY (evenement_id) REFERENCES evenement(id) ON DELETE RESTRICT
                ) ENGINE=InnoDB""");
        ddl(c, """
                CREATE TABLE IF NOT EXISTS billet (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  reservation_id INT NOT NULL UNIQUE,
                  evenement_id INT NOT NULL,
                  code VARCHAR(20) NOT NULL UNIQUE,
                  quantite INT NOT NULL,
                  statut VARCHAR(20) NOT NULL DEFAULT 'VALIDE',
                  scanne_le DATETIME NULL,
                  scanne_par INT NULL,
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  INDEX idx_billet_event (evenement_id, statut),
                  CONSTRAINT fk_billet_reservation FOREIGN KEY (reservation_id) REFERENCES reservation(id) ON DELETE CASCADE,
                  CONSTRAINT fk_billet_event FOREIGN KEY (evenement_id) REFERENCES evenement(id) ON DELETE RESTRICT,
                  CONSTRAINT fk_billet_scanneur FOREIGN KEY (scanne_par) REFERENCES utilisateur(id) ON DELETE SET NULL
                ) ENGINE=InnoDB""");
        ddl(c, """
                CREATE TABLE IF NOT EXISTS scan_billet (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  billet_id INT NULL,
                  evenement_id INT NULL,
                  code_saisi VARCHAR(120) NOT NULL,
                  resultat VARCHAR(20) NOT NULL,
                  message VARCHAR(255) NOT NULL,
                  scanne_par INT NULL,
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  INDEX idx_scan_event (evenement_id, created_at),
                  INDEX idx_scan_par (scanne_par, created_at),
                  CONSTRAINT fk_scan_billet FOREIGN KEY (billet_id) REFERENCES billet(id) ON DELETE SET NULL,
                  CONSTRAINT fk_scan_event FOREIGN KEY (evenement_id) REFERENCES evenement(id) ON DELETE CASCADE,
                  CONSTRAINT fk_scan_par FOREIGN KEY (scanne_par) REFERENCES utilisateur(id) ON DELETE SET NULL
                ) ENGINE=InnoDB""");
        ddl(c, """
                CREATE TABLE IF NOT EXISTS mission (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  evenement_id INT NOT NULL,
                  titre VARCHAR(200) NOT NULL,
                  description TEXT,
                  lieu VARCHAR(200),
                  avantage VARCHAR(200),
                  icone VARCHAR(50) NOT NULL DEFAULT 'volunteer_activism',
                  quota INT NOT NULL,
                  statut VARCHAR(20) NOT NULL DEFAULT 'OUVERTE',
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  INDEX idx_mission_event (evenement_id),
                  CONSTRAINT fk_mission_event FOREIGN KEY (evenement_id) REFERENCES evenement(id) ON DELETE CASCADE
                ) ENGINE=InnoDB""");
        ddl(c, """
                CREATE TABLE IF NOT EXISTS candidature (
                  id INT AUTO_INCREMENT PRIMARY KEY,
                  mission_id INT NOT NULL,
                  utilisateur_id INT NOT NULL,
                  etablissement VARCHAR(200),
                  competences TEXT,
                  disponibilite VARCHAR(100),
                  statut VARCHAR(20) NOT NULL DEFAULT 'EN_ATTENTE',
                  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                  UNIQUE KEY uk_candidature (mission_id, utilisateur_id),
                  INDEX idx_candidature_user (utilisateur_id),
                  CONSTRAINT fk_candidature_mission FOREIGN KEY (mission_id) REFERENCES mission(id) ON DELETE CASCADE,
                  CONSTRAINT fk_candidature_user FOREIGN KEY (utilisateur_id) REFERENCES utilisateur(id) ON DELETE CASCADE
                ) ENGINE=InnoDB""");
    }

    // ------------------------------------------------------------------ donnees de reference
    private static void donneesDeReference(Connection c) {
        for (String s : new String[]{"EVENTN", "Eventbrite"}) {
            if (Sql.nombre(c, "SELECT COUNT(*) FROM source WHERE nom = ?", s) == 0) {
                Sql.maj(c, "INSERT INTO source (nom, url) VALUES (?, ?)", s,
                        s.equals("Eventbrite") ? "https://www.eventbrite.com" : AppConfig.APP_URL);
            }
        }
        for (String n : new String[]{"Concert", "Conference", "Sport", "Festival", "Hackathon", "Culture", "Volontariat", "Salon"}) {
            Sql.maj(c, "INSERT IGNORE INTO categorie (nom) VALUES (?)", n);
        }
        // nom, adresse, ville, latitude, longitude, region
        Object[][] lieux = {
                {"Theatre Municipal", "Avenue Habib Bourguiba", "Tunis", 36.7992, 10.1800, "grand-tunis"},
                {"Amphitheatre Romain", "Site archeologique", "Carthage", 36.8528, 10.3233, "grand-tunis"},
                {"Palais des Congres", "Avenue Mohammed V", "Tunis", 36.8115, 10.1840, "grand-tunis"},
                {"Village de Sidi Bou Said", "Esplanade", "Sidi Bou Said", 36.8700, 10.3500, "grand-tunis"},
                {"Campus El Ghazala", "Technopole", "Ariana", 36.8970, 10.1890, "grand-tunis"},
                {"Yasmine Hammamet", "Zone touristique", "Hammamet", 36.4000, 10.6100, "cap-bon"},
                {"Port El Kantaoui", "Port de plaisance", "Sousse", 35.8930, 10.5950, "sahel"},
                {"Parc des Expositions", "Route de Tunis", "Sfax", 34.7400, 10.7600, "sahel"},
                {"Oasis de Tozeur", "Palmeraie", "Tozeur", 33.9200, 8.1300, "sud"},
                {"Houmt Souk", "Place centrale", "Djerba", 33.8750, 10.8570, "sud"},
                {"Stade Olympique de Rades", "Rades", "Ben Arous", 36.7660, 10.2740, "grand-tunis"},
                {"Corniche de Bizerte", "Vieux port", "Bizerte", 37.2744, 9.8739, "nord"},
                {"Ribat de Monastir", "Centre ville", "Monastir", 35.7770, 10.8262, "sahel"},
                {"Grande Mosquee de Kairouan", "Medina", "Kairouan", 35.6781, 10.0963, "sahel"},
        };
        for (Object[] l : lieux) {
            Long id = Sql.un(c, "SELECT id FROM lieu WHERE nom = ? AND ville = ?", rs -> rs.getLong(1), l[0], l[2]);
            if (id == null) {
                Sql.maj(c, "INSERT INTO lieu (nom, adresse, ville, latitude, longitude, region) VALUES (?,?,?,?,?,?)",
                        l[0], l[1], l[2], l[3], l[4], l[5]);
            } else {
                Sql.maj(c, "UPDATE lieu SET latitude = COALESCE(latitude, ?), longitude = COALESCE(longitude, ?), "
                        + "region = COALESCE(region, ?) WHERE id = ?", l[3], l[4], l[5], id);
            }
        }
    }

    private static void administrateur(Connection c) {
        if (AppConfig.ADMIN_EMAIL.isBlank() || AppConfig.ADMIN_PASSWORD.isBlank()) {
            return;
        }
        String email = AppConfig.ADMIN_EMAIL.toLowerCase();
        Long id = Sql.un(c, "SELECT id FROM utilisateur WHERE email = ?", rs -> rs.getLong(1), email);
        if (id == null) {
            Sql.maj(c, "INSERT INTO utilisateur (nom, email, mot_de_passe, role, email_verifie, organisateur_verifie) "
                    + "VALUES (?,?,?,'ADMIN',1,1)", "Administrateur", email, MotDePasseUtil.hasher(AppConfig.ADMIN_PASSWORD));
            System.out.println("[init] Compte administrateur cree : " + email);
        } else {
            Sql.maj(c, "UPDATE utilisateur SET role='ADMIN', statut='ACTIF' WHERE id = ?", id);
        }
    }

    // ------------------------------------------------------------------ helpers DDL
    static void ddl(Connection c, String sql) {
        try (Statement st = c.createStatement()) {
            st.execute(sql);
        } catch (SQLException e) {
            throw new IllegalStateException("Migration impossible : " + e.getMessage() + "\n" + sql, e);
        }
    }

    /** Ajoute la colonne si absente. Retourne true si elle vient d'etre creee. */
    static boolean colonne(Connection c, String table, String colonne, String definition) {
        long n = Sql.nombre(c, "SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() "
                + "AND TABLE_NAME = ? AND COLUMN_NAME = ?", table, colonne);
        if (n > 0) {
            return false;
        }
        ddl(c, "ALTER TABLE " + table + " ADD COLUMN " + colonne + " " + definition);
        return true;
    }

    static void index(Connection c, String table, String nom, String colonnes) {
        long n = Sql.nombre(c, "SELECT COUNT(*) FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() "
                + "AND TABLE_NAME = ? AND INDEX_NAME = ?", table, nom);
        if (n == 0) {
            ddl(c, "CREATE INDEX " + nom + " ON " + table + " (" + colonnes + ")");
        }
    }

    static boolean contrainteExiste(Connection c, String table, String nom) {
        return Sql.nombre(c, "SELECT COUNT(*) FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() "
                + "AND TABLE_NAME = ? AND CONSTRAINT_NAME = ?", table, nom) > 0;
    }

    static String regleSuppression(Connection c, String contrainte) {
        return Sql.un(c, "SELECT DELETE_RULE FROM information_schema.REFERENTIAL_CONSTRAINTS "
                + "WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = ?", rs -> rs.getString(1), contrainte);
    }

    @SuppressWarnings("unused")
    private static LocalDateTime maintenant() {
        return LocalDateTime.now();
    }
}
