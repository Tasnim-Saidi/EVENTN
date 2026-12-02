package tn.enicarthage.agregateur_evenements.config;

import java.util.Arrays;
import java.util.List;

/** Configuration lue depuis les variables d'environnement (aucun secret en dur dans le code). */
public final class AppConfig {

    private AppConfig() {
    }

    public static String get(String cle, String defaut) {
        String v = System.getenv(cle);
        return v == null || v.isBlank() ? defaut : v.trim();
    }

    public static int getInt(String cle, int defaut) {
        try {
            return Integer.parseInt(get(cle, String.valueOf(defaut)));
        } catch (NumberFormatException e) {
            return defaut;
        }
    }

    public static boolean getBool(String cle, boolean defaut) {
        return Boolean.parseBoolean(get(cle, String.valueOf(defaut)));
    }

    public static final String DB_HOST = get("DB_HOST", "localhost");
    public static final int DB_PORT = getInt("DB_PORT", 3306);
    public static final String DB_NAME = get("DB_NAME", "agregateur_evenements");
    public static final String DB_USER = get("DB_USER", "root");
    public static final String DB_PASSWORD = get("DB_PASSWORD", "");

    public static final int PORT = getInt("PORT", 8081);
    /** URL publique du front (liens des e-mails). */
    public static final String APP_URL = get("APP_URL", "http://localhost:5173");
    public static final List<String> CORS_ORIGINS =
            Arrays.asList(get("CORS_ORIGINS", "http://localhost:5173,http://localhost:4173").split("\\s*,\\s*"));

    public static final int SESSION_HEURES = getInt("SESSION_HOURS", 72);
    public static final boolean EXIGER_EMAIL_VERIFIE = getBool("REQUIRE_EMAIL_VERIFICATION", false);
    /** Secret de signature des QR codes : A DEFINIR en production. */
    public static final String QR_SECRET = get("QR_SECRET", "dev-only-qr-secret-change-me");

    /** Compte administrateur cree/maintenu au demarrage si les deux variables sont definies. */
    public static final String ADMIN_EMAIL = get("ADMIN_EMAIL", "");
    public static final String ADMIN_PASSWORD = get("ADMIN_PASSWORD", "");
    /** Insere quelques evenements/missions d'exemple dans une base sans evenement. */
    public static final boolean SEED_DEMO = getBool("SEED_DEMO", true);

    public static final String MAIL_HOST = get("MAIL_HOST", "");
    public static final int MAIL_PORT = getInt("MAIL_PORT", 587);
    public static final String MAIL_USER = get("MAIL_USER", "");
    public static final String MAIL_PASSWORD = get("MAIL_PASSWORD", "");
    public static final String MAIL_FROM = get("MAIL_FROM", "no-reply@eventn.tn");

    /** Limite des routes d'authentification : N requetes par fenetre (secondes) et par IP+cle. */
    public static final int RATE_LIMIT_AUTH = getInt("RATE_LIMIT_AUTH", 10);
    public static final int RATE_LIMIT_FENETRE_SEC = getInt("RATE_LIMIT_WINDOW_SEC", 300);

    /** Nombre maximum de places par utilisateur et par evenement. */
    public static final int MAX_PLACES_PAR_UTILISATEUR = getInt("MAX_PLACES_PER_USER", 10);
}
