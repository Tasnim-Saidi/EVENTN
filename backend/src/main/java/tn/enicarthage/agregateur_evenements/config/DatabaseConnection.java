package tn.enicarthage.agregateur_evenements.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;

import java.sql.Connection;
import java.sql.SQLException;

/** Pool de connexions HikariCP (parametres via variables d'environnement, voir AppConfig). */
public final class DatabaseConnection {

    // Le fuseau de la session SQL est aligne sur celui de la JVM (decalage numerique : fonctionne aussi avec
    // MariaDB sans tables de fuseaux) afin que NOW() et les dates Java soient coherents.
    private static final String OPTIONS =
            "?useSSL=false&connectionTimeZone=" + java.net.URLEncoder.encode(
                    java.time.ZoneId.systemDefault().getRules().getOffset(java.time.Instant.now()).getId().replace("Z", "+00:00"),
                    java.nio.charset.StandardCharsets.UTF_8)
                    + "&forceConnectionTimeZoneToSession=true&allowPublicKeyRetrieval=true&characterEncoding=UTF-8";
    private static HikariDataSource source;

    private DatabaseConnection() {
    }

    public static String urlServeur() {
        return "jdbc:mysql://" + AppConfig.DB_HOST + ":" + AppConfig.DB_PORT + "/" + OPTIONS;
    }

    private static synchronized HikariDataSource source() {
        if (source == null) {
            HikariConfig c = new HikariConfig();
            c.setJdbcUrl("jdbc:mysql://" + AppConfig.DB_HOST + ":" + AppConfig.DB_PORT + "/"
                    + AppConfig.DB_NAME + OPTIONS);
            c.setUsername(AppConfig.DB_USER);
            c.setPassword(AppConfig.DB_PASSWORD);
            c.setMaximumPoolSize(AppConfig.getInt("DB_POOL_SIZE", 10));
            c.setPoolName("eventn-pool");
            source = new HikariDataSource(c);
        }
        return source;
    }

    public static Connection getConnection() throws SQLException {
        return source().getConnection();
    }

    public static synchronized void fermer() {
        if (source != null) {
            source.close();
            source = null;
        }
    }

    /** Initialise / migre la base SANS la detruire (idempotent). */
    public static void main(String[] args) {
        try {
            SchemaInitializer.initialiser();
            System.out.println("Base initialisee / migree avec succes.");
            fermer();
        } catch (Exception e) {
            System.err.println("Erreur d'initialisation de la base : " + e.getMessage());
            System.exit(1);
        }
    }
}
