package tn.enicarthage.agregateur_evenements.util;

import tn.enicarthage.agregateur_evenements.config.AppConfig;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;

/** Signe le contenu des QR codes (HMAC-SHA256) : "CODE.SIGNATURE". */
public final class QrSigner {

    private QrSigner() {
    }

    private static String hmac(String code) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(AppConfig.QR_SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(code.getBytes(StandardCharsets.UTF_8))).substring(0, 16);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    public static String contenu(String code) {
        return code + "." + hmac(code);
    }

    /** Retourne le code si la signature est valide, sinon null. */
    public static String verifier(String contenu) {
        int i = contenu.lastIndexOf('.');
        if (i < 0) {
            return null;
        }
        String code = contenu.substring(0, i);
        String sig = contenu.substring(i + 1);
        boolean ok = MessageDigest.isEqual(hmac(code).getBytes(StandardCharsets.UTF_8), sig.getBytes(StandardCharsets.UTF_8));
        return ok ? code : null;
    }
}
