package tn.enicarthage.agregateur_evenements.util;

import java.util.regex.Pattern;

/** Aides de validation d'entrees. Toutes levent IllegalArgumentException (HTTP 400). */
public final class Valid {

    private static final Pattern EMAIL = Pattern.compile("^[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private Valid() {
    }

    public static String texte(String v, String champ, int min, int max) {
        String t = v == null ? "" : v.trim();
        if (t.length() < min || (min >= 1 && t.isEmpty())) {
            throw new IllegalArgumentException(min <= 1 ? champ + " est obligatoire." : champ + " : " + min + " caracteres minimum.");
        }
        if (t.length() > max) {
            throw new IllegalArgumentException(champ + " : " + max + " caracteres maximum.");
        }
        return t;
    }

    public static String texteOptionnel(String v, String champ, int max) {
        if (v == null || v.isBlank()) {
            return null;
        }
        return texte(v, champ, 0, max);
    }

    public static String email(String v) {
        String e = v == null ? "" : v.trim().toLowerCase();
        if (e.length() > 191 || !EMAIL.matcher(e).matches()) {
            throw new IllegalArgumentException("Email invalide.");
        }
        return e;
    }

    public static String motDePasse(String v) {
        if (v == null || v.length() < 8) {
            throw new IllegalArgumentException("Le mot de passe doit contenir au moins 8 caracteres.");
        }
        if (v.length() > 72) {
            throw new IllegalArgumentException("Le mot de passe est trop long (72 caracteres max).");
        }
        if (!v.matches(".*[A-Za-z].*") || !v.matches(".*\\d.*")) {
            throw new IllegalArgumentException("Le mot de passe doit contenir au moins une lettre et un chiffre.");
        }
        return v;
    }

    public static String url(String v, String champ) {
        String t = texteOptionnel(v, champ, 500);
        if (t != null && !t.matches("(?i)^https?://\\S+$")) {
            throw new IllegalArgumentException(champ + " doit etre une URL http(s) valide.");
        }
        return t;
    }
}
