package tn.enicarthage.agregateur_evenements.service;

import tn.enicarthage.agregateur_evenements.config.AppConfig;
import tn.enicarthage.agregateur_evenements.dao.JetonDAO;
import tn.enicarthage.agregateur_evenements.dao.SessionTokenDAO;
import tn.enicarthage.agregateur_evenements.dao.Sql;
import tn.enicarthage.agregateur_evenements.dao.UtilisateurDAO;
import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.exception.ConflictException;
import tn.enicarthage.agregateur_evenements.exception.ForbiddenException;
import tn.enicarthage.agregateur_evenements.exception.UnauthorizedException;
import tn.enicarthage.agregateur_evenements.main.MailService;
import tn.enicarthage.agregateur_evenements.model.Role;
import tn.enicarthage.agregateur_evenements.model.Utilisateur;
import tn.enicarthage.agregateur_evenements.util.MotDePasseUtil;
import tn.enicarthage.agregateur_evenements.util.RateLimiter;
import tn.enicarthage.agregateur_evenements.util.TokenUtil;
import tn.enicarthage.agregateur_evenements.util.Valid;

import java.sql.Connection;
import java.time.LocalDateTime;

public class AuthService {

    private static final String RESET = "RESET_MDP";
    private static final String VERIF = "VERIF_EMAIL";

    private final UtilisateurDAO utilisateurs = new UtilisateurDAO();
    private final SessionTokenDAO sessions = new SessionTokenDAO();
    private final JetonDAO jetons = new JetonDAO();

    // ------------------------------------------------------------------ inscription / connexion
    public Reponses.Utilisateur inscrire(Requetes.Inscription r) {
        if (r == null) {
            throw new IllegalArgumentException("Donnees manquantes.");
        }
        String nom = Valid.texte(r.nom(), "Le nom", 1, 100);
        String email = Valid.email(r.email());
        String mdp = Valid.motDePasse(r.motDePasse());
        Role role = r.role() == null || r.role().isBlank() ? Role.USER : Role.de(r.role());
        if (role == Role.ADMIN) {
            throw new ForbiddenException("Le role ADMIN ne peut pas etre choisi a l'inscription.");
        }
        String organisation = Valid.texteOptionnel(r.organisation(), "L'organisation", 150);
        String hash = MotDePasseUtil.hasher(mdp);

        return Sql.transaction(c -> {
            if (utilisateurs.trouverParEmail(c, email) != null) {
                throw new ConflictException("Cet email est deja utilise.");
            }
            int id = utilisateurs.creer(c, nom, email, hash, role, organisation);
            Utilisateur u = utilisateurs.trouverParId(c, id);
            envoyerVerification(c, u);
            return Reponses.Utilisateur.de(u);
        });
    }

    public Reponses.Auth connecter(Requetes.Connexion r) {
        if (r == null || r.email() == null || r.motDePasse() == null) {
            throw new IllegalArgumentException("Email et mot de passe obligatoires.");
        }
        String email = r.email().trim().toLowerCase();
        RateLimiter.verifier("login:" + email, AppConfig.RATE_LIMIT_AUTH, AppConfig.RATE_LIMIT_FENETRE_SEC);

        return Sql.transaction(c -> {
            Utilisateur u = utilisateurs.trouverParEmail(c, email);
            // Meme message dans tous les cas : on ne revele pas si l'email existe
            if (u == null) {
                MotDePasseUtil.travailFactice(r.motDePasse());
                throw new UnauthorizedException("Email ou mot de passe incorrect.");
            }
            if (!MotDePasseUtil.verifier(r.motDePasse(), u.motDePasse())) {
                throw new UnauthorizedException("Email ou mot de passe incorrect.");
            }
            if (!u.actif()) {
                throw new ForbiddenException("Ce compte est suspendu. Contactez l'administration.");
            }
            if (AppConfig.EXIGER_EMAIL_VERIFIE && !u.emailVerifie()) {
                throw new ForbiddenException("Veuillez confirmer votre adresse e-mail avant de vous connecter.");
            }
            if (MotDePasseUtil.estLegacy(u.motDePasse())) {
                utilisateurs.majMotDePasse(c, u.id(), MotDePasseUtil.hasher(r.motDePasse())); // migration vers BCrypt
            }
            String token = TokenUtil.generer();
            LocalDateTime expiration = LocalDateTime.now().plusHours(AppConfig.SESSION_HEURES);
            sessions.creer(c, u.id(), TokenUtil.hasher(token), expiration);
            utilisateurs.toucherConnexion(c, u.id());
            sessions.purgerExpirees(c);
            return new Reponses.Auth(token, expiration, Reponses.Utilisateur.de(u));
        });
    }

    public void deconnecter(String enteteAuthorization) {
        String token = extraireToken(enteteAuthorization);
        Sql.avec(c -> {
            sessions.supprimer(c, TokenUtil.hasher(token));
            return null;
        });
    }

    /** Verifie le token de l'en-tete et retourne l'utilisateur connecte (401/403 sinon). */
    public Utilisateur authentifier(String enteteAuthorization) {
        String token = extraireToken(enteteAuthorization);
        return Sql.avec(c -> {
            Integer id = sessions.trouverUtilisateurId(c, TokenUtil.hasher(token));
            if (id == null) {
                throw new UnauthorizedException("Session invalide ou expiree.");
            }
            Utilisateur u = utilisateurs.trouverParId(c, id);
            if (u == null) {
                throw new UnauthorizedException("Session invalide ou expiree.");
            }
            if (!u.actif()) {
                throw new ForbiddenException("Ce compte est suspendu.");
            }
            return u;
        });
    }

    // ------------------------------------------------------------------ mot de passe oublie / reinitialisation
    public void motDePasseOublie(String emailBrut) {
        String email = Valid.email(emailBrut);
        RateLimiter.verifier("reset:" + email, 3, 3600);
        Sql.transaction(c -> {
            Utilisateur u = utilisateurs.trouverParEmail(c, email);
            if (u != null && u.actif()) {
                String token = TokenUtil.generer();
                jetons.creer(c, u.id(), RESET, TokenUtil.hasher(token), LocalDateTime.now().plusHours(1));
                MailService.envoyer(u.email(), "Reinitialisation de votre mot de passe EVENTN",
                        "Bonjour " + u.nom() + ",\n\nPour choisir un nouveau mot de passe (lien valable 1 heure) :\n"
                                + AppConfig.APP_URL + "/reinitialiser-mot-de-passe?token=" + token
                                + "\n\nSi vous n'etes pas a l'origine de cette demande, ignorez ce message.");
            }
            return null;
        });
        // La reponse est identique que le compte existe ou non (pas d'enumeration de comptes).
    }

    public void reinitialiser(Requetes.Reinitialisation r) {
        if (r == null || r.token() == null || r.token().isBlank()) {
            throw new IllegalArgumentException("Lien invalide ou expire.");
        }
        String mdp = Valid.motDePasse(r.motDePasse());
        Sql.transaction(c -> {
            Integer id = jetons.consommer(c, RESET, TokenUtil.hasher(r.token().trim()));
            if (id == null) {
                throw new IllegalArgumentException("Lien invalide ou expire.");
            }
            utilisateurs.majMotDePasse(c, id, MotDePasseUtil.hasher(mdp));
            utilisateurs.marquerEmailVerifie(c, id); // l'acces a la boite mail est prouve
            sessions.supprimerParUtilisateur(c, id); // deconnecte tous les appareils
            return null;
        });
    }

    // ------------------------------------------------------------------ verification d'e-mail
    public void verifierEmail(String token) {
        if (token == null || token.isBlank()) {
            throw new IllegalArgumentException("Lien invalide ou expire.");
        }
        Sql.transaction(c -> {
            Integer id = jetons.consommer(c, VERIF, TokenUtil.hasher(token.trim()));
            if (id == null) {
                throw new IllegalArgumentException("Lien invalide ou expire.");
            }
            utilisateurs.marquerEmailVerifie(c, id);
            return null;
        });
    }

    public void renvoyerVerification(Utilisateur u) {
        if (u.emailVerifie()) {
            throw new ConflictException("Votre adresse e-mail est deja confirmee.");
        }
        RateLimiter.verifier("verif:" + u.id(), 3, 3600);
        Sql.transaction(c -> {
            envoyerVerification(c, u);
            return null;
        });
    }

    private void envoyerVerification(Connection c, Utilisateur u) {
        String token = TokenUtil.generer();
        jetons.creer(c, u.id(), VERIF, TokenUtil.hasher(token), LocalDateTime.now().plusHours(48));
        MailService.envoyer(u.email(), "Confirmez votre adresse e-mail EVENTN",
                "Bonjour " + u.nom() + ",\n\nBienvenue sur EVENTN Tunisie. Confirmez votre adresse e-mail (lien valable 48 h) :\n"
                        + AppConfig.APP_URL + "/verifier-email?token=" + token);
    }

    // ------------------------------------------------------------------ profil
    public Reponses.Utilisateur majProfil(Utilisateur u, Requetes.Profil r) {
        String nom = Valid.texte(r == null ? null : r.nom(), "Le nom", 1, 100);
        String org = Valid.texteOptionnel(r.organisation(), "L'organisation", 150);
        return Sql.transaction(c -> {
            utilisateurs.majProfil(c, u.id(), nom, org);
            return Reponses.Utilisateur.de(utilisateurs.trouverParId(c, u.id()));
        });
    }

    public void changerMotDePasse(Utilisateur u, Requetes.ChangementMotDePasse r) {
        if (r == null || r.ancien() == null) {
            throw new IllegalArgumentException("Donnees manquantes.");
        }
        RateLimiter.verifier("chpwd:" + u.id(), 5, 900);
        String nouveau = Valid.motDePasse(r.nouveau());
        if (!MotDePasseUtil.verifier(r.ancien(), u.motDePasse())) {
            throw new IllegalArgumentException("Mot de passe actuel incorrect.");
        }
        Sql.avec(c -> {
            utilisateurs.majMotDePasse(c, u.id(), MotDePasseUtil.hasher(nouveau));
            return null;
        });
    }

    /** Passage USER -> ORGANIZER (self-service). Un ADMIN reste ADMIN. */
    public Reponses.Utilisateur devenirOrganisateur(Utilisateur u) {
        return Sql.transaction(c -> {
            if (u.role() == Role.USER) {
                utilisateurs.majRole(c, u.id(), Role.ORGANIZER);
            }
            return Reponses.Utilisateur.de(utilisateurs.trouverParId(c, u.id()));
        });
    }

    public Reponses.Utilisateur moi(Utilisateur u) {
        return Reponses.Utilisateur.de(u);
    }

    // En-tete attendu : "Authorization: Bearer <token>"
    private String extraireToken(String entete) {
        if (entete == null || !entete.startsWith("Bearer ")) {
            throw new UnauthorizedException("Authentification requise.");
        }
        String token = entete.substring(7).trim();
        if (token.isEmpty() || token.length() > 200) {
            throw new UnauthorizedException("Authentification requise.");
        }
        return token;
    }
}
