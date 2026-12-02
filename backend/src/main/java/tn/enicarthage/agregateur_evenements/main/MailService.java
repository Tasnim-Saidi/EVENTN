package tn.enicarthage.agregateur_evenements.main;

import jakarta.mail.Authenticator;
import jakarta.mail.Message;
import jakarta.mail.PasswordAuthentication;
import jakarta.mail.Session;
import jakarta.mail.Transport;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import tn.enicarthage.agregateur_evenements.config.AppConfig;

import java.util.Properties;
import java.util.concurrent.Executors;

/**
 * Envoi d'e-mails. Si MAIL_HOST n'est pas defini, le message est ecrit dans la console du serveur
 * (mode developpement) : cela permet de tester la verification d'e-mail et la reinitialisation de mot de passe.
 */
public final class MailService {

    private static final java.util.concurrent.ExecutorService POOL = Executors.newVirtualThreadPerTaskExecutor();

    private MailService() {
    }

    public static void envoyer(String destinataire, String sujet, String texte) {
        if (AppConfig.MAIL_HOST.isBlank()) {
            System.out.println("[MAIL:console] A: " + destinataire + " | " + sujet + "\n" + texte + "\n");
            return;
        }
        POOL.submit(() -> {
            try {
                Properties p = new Properties();
                p.put("mail.smtp.host", AppConfig.MAIL_HOST);
                p.put("mail.smtp.port", String.valueOf(AppConfig.MAIL_PORT));
                p.put("mail.smtp.starttls.enable", "true");
                boolean auth = !AppConfig.MAIL_USER.isBlank();
                p.put("mail.smtp.auth", String.valueOf(auth));
                Session s = auth
                        ? Session.getInstance(p, new Authenticator() {
                            @Override
                            protected PasswordAuthentication getPasswordAuthentication() {
                                return new PasswordAuthentication(AppConfig.MAIL_USER, AppConfig.MAIL_PASSWORD);
                            }
                        })
                        : Session.getInstance(p);
                MimeMessage m = new MimeMessage(s);
                m.setFrom(new InternetAddress(AppConfig.MAIL_FROM));
                m.setRecipients(Message.RecipientType.TO, InternetAddress.parse(destinataire));
                m.setSubject(sujet, "UTF-8");
                m.setText(texte, "UTF-8");
                Transport.send(m);
            } catch (Exception e) {
                System.err.println("[MAIL] Echec d'envoi : " + e.getMessage());
            }
        });
    }
}
