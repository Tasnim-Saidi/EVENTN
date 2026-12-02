package tn.enicarthage.agregateur_evenements.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.HexFormat;

public final class TokenUtil {

    private static final SecureRandom ALEATOIRE = new SecureRandom();

    private TokenUtil() {
    }

    /** 32 octets aleatoires = 64 caracteres hexadecimaux. */
    public static String generer() {
        byte[] octets = new byte[32];
        ALEATOIRE.nextBytes(octets);
        return HexFormat.of().formatHex(octets);
    }

    /** Seul le hash SHA-256 est stocke en base : une fuite de la table ne donne aucun token utilisable. */
    public static String hasher(String token) {
        try {
            byte[] h = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(h);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    /** Code de billet : TN-XXXXXXXXXXXX (12 hex, 48 bits aleatoires). */
    public static String codeBillet() {
        byte[] o = new byte[6];
        ALEATOIRE.nextBytes(o);
        return "TN-" + HexFormat.of().withUpperCase().formatHex(o);
    }
}
