package tn.enicarthage.agregateur_evenements.util;

import org.mindrot.jbcrypt.BCrypt;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.spec.InvalidKeySpecException;
import java.util.Base64;

/** Hachage BCrypt. Les anciens hash PBKDF2 ("sel:hash") restent verifiables puis sont migres a la connexion. */
public final class MotDePasseUtil {

    private static final int COUT = 12;
    private static final String FAUX_HASH = BCrypt.hashpw("dummy-password", BCrypt.gensalt(COUT));

    private MotDePasseUtil() {
    }

    public static String hasher(String motDePasse) {
        return BCrypt.hashpw(motDePasse, BCrypt.gensalt(COUT));
    }

    public static boolean verifier(String motDePasse, String stocke) {
        if (stocke == null) {
            return false;
        }
        if (stocke.startsWith("$2")) {
            try {
                return BCrypt.checkpw(motDePasse, stocke);
            } catch (IllegalArgumentException e) {
                return false;
            }
        }
        return verifierLegacy(motDePasse, stocke);
    }

    /** Travail factice pour ne pas reveler (par le temps de reponse) qu'un e-mail n'existe pas. */
    public static void travailFactice(String motDePasse) {
        BCrypt.checkpw(motDePasse, FAUX_HASH);
    }

    public static boolean estLegacy(String stocke) {
        return stocke != null && !stocke.startsWith("$2");
    }

    private static boolean verifierLegacy(String motDePasse, String stocke) {
        String[] parties = stocke.split(":");
        if (parties.length != 2) {
            return false;
        }
        try {
            byte[] sel = Base64.getDecoder().decode(parties[0]);
            byte[] attendu = Base64.getDecoder().decode(parties[1]);
            PBEKeySpec spec = new PBEKeySpec(motDePasse.toCharArray(), sel, 65536, 256);
            byte[] calcule = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
            return MessageDigest.isEqual(attendu, calcule);
        } catch (NoSuchAlgorithmException | InvalidKeySpecException | IllegalArgumentException e) {
            return false;
        }
    }
}
