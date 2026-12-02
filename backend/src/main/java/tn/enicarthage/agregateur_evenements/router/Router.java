package tn.enicarthage.agregateur_evenements.router;

import com.sun.net.httpserver.HttpExchange;
import tn.enicarthage.agregateur_evenements.config.AppConfig;
import tn.enicarthage.agregateur_evenements.controller.AdminController;
import tn.enicarthage.agregateur_evenements.controller.AuthController;
import tn.enicarthage.agregateur_evenements.controller.EvenementController;
import tn.enicarthage.agregateur_evenements.controller.MissionController;
import tn.enicarthage.agregateur_evenements.controller.RefController;
import tn.enicarthage.agregateur_evenements.controller.ReservationController;
import tn.enicarthage.agregateur_evenements.exception.ConflictException;
import tn.enicarthage.agregateur_evenements.exception.ForbiddenException;
import tn.enicarthage.agregateur_evenements.exception.ResourceNotFoundException;
import tn.enicarthage.agregateur_evenements.exception.TooManyRequestsException;
import tn.enicarthage.agregateur_evenements.exception.UnauthorizedException;
import tn.enicarthage.agregateur_evenements.http.Ctx;
import tn.enicarthage.agregateur_evenements.http.Reponse;
import tn.enicarthage.agregateur_evenements.model.Utilisateur;
import tn.enicarthage.agregateur_evenements.service.AdminService;
import tn.enicarthage.agregateur_evenements.service.AuthService;
import tn.enicarthage.agregateur_evenements.service.EvenementService;
import tn.enicarthage.agregateur_evenements.service.MissionService;
import tn.enicarthage.agregateur_evenements.service.ReferenceService;
import tn.enicarthage.agregateur_evenements.service.ReservationService;
import tn.enicarthage.agregateur_evenements.util.Json;
import tn.enicarthage.agregateur_evenements.util.RateLimiter;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Table de routage + garde-fous transverses : CORS, en-tetes de securite, authentification,
 * controle des roles, limitation de debit et traduction des exceptions en codes HTTP.
 * Les URLs n'ont pas de prefixe /api (le proxy Vite le retire).
 */
public class Router {

    enum Acces { PUBLIC, OPTIONNEL, CONNECTE, ORGANISATEUR, ADMIN }

    @FunctionalInterface
    interface Handler {
        Object handle(Ctx c) throws Exception;
    }

    private record Route(String methode, String[] segments, Acces acces, boolean limite, Handler handler) {
    }

    private final List<Route> routes = new ArrayList<>();
    private final AuthService auth = new AuthService();

    public Router() {
        EvenementService evenementService = new EvenementService();
        ReservationService reservationService = new ReservationService();
        AuthController authC = new AuthController(auth);
        EvenementController evC = new EvenementController(evenementService, reservationService);
        RefController refC = new RefController(new ReferenceService());
        ReservationController resC = new ReservationController(reservationService);
        MissionController misC = new MissionController(new MissionService());
        AdminController admC = new AdminController(new AdminService());

        // ---- racine et sante
        add("GET", "/", Acces.PUBLIC, false, c -> Map.of(
                "service", "EVENTN Tunisie API",
                "statut", "ok",
                "exemples", List.of("/sante", "/evenements", "/categories", "/lieux", "/statistiques/publiques"),
                "documentation", "voir README.md (section API)"));
        add("GET", "/sante", Acces.PUBLIC, false, c -> Map.of("statut", "ok"));

        // ---- authentification
        add("POST", "/auth/inscription", Acces.PUBLIC, true, authC::inscrire);
        add("POST", "/auth/connexion", Acces.PUBLIC, true, authC::connecter);
        add("POST", "/auth/mot-de-passe-oublie", Acces.PUBLIC, true, authC::motDePasseOublie);
        add("POST", "/auth/reinitialiser-mot-de-passe", Acces.PUBLIC, true, authC::reinitialiser);
        add("POST", "/auth/verifier-email", Acces.PUBLIC, true, authC::verifierEmail);
        add("POST", "/auth/deconnexion", Acces.CONNECTE, false, authC::deconnecter);
        add("GET", "/auth/moi", Acces.CONNECTE, false, authC::moi);
        add("PUT", "/auth/moi", Acces.CONNECTE, false, authC::majProfil);
        add("POST", "/auth/changer-mot-de-passe", Acces.CONNECTE, false, authC::changerMotDePasse);
        add("POST", "/auth/devenir-organisateur", Acces.CONNECTE, false, authC::devenirOrganisateur);
        add("POST", "/auth/renvoyer-verification", Acces.CONNECTE, false, authC::renvoyerVerification);

        // ---- evenements
        add("GET", "/evenements", Acces.PUBLIC, false, evC::lister);
        add("POST", "/evenements", Acces.ORGANISATEUR, false, evC::creer);
        add("GET", "/evenements/{id}", Acces.OPTIONNEL, false, evC::obtenir);
        add("PUT", "/evenements/{id}", Acces.ORGANISATEUR, false, evC::modifier);
        add("DELETE", "/evenements/{id}", Acces.ORGANISATEUR, false, evC::supprimer);
        add("PATCH", "/evenements/{id}/publication", Acces.ORGANISATEUR, false, evC::publier);
        add("GET", "/evenements/{id}/reservations", Acces.ORGANISATEUR, false, evC::reservationsEvenement);

        // ---- donnees de reference
        add("GET", "/categories", Acces.PUBLIC, false, refC::categories);
        add("GET", "/lieux", Acces.PUBLIC, false, refC::lieux);
        add("GET", "/sources", Acces.PUBLIC, false, refC::sources);
        add("POST", "/categories", Acces.ADMIN, false, refC::creerCategorie);
        add("PUT", "/categories/{id}", Acces.ADMIN, false, refC::majCategorie);
        add("DELETE", "/categories/{id}", Acces.ADMIN, false, refC::supprimerCategorie);
        add("POST", "/lieux", Acces.ORGANISATEUR, false, refC::creerLieu);
        add("PUT", "/lieux/{id}", Acces.ADMIN, false, refC::majLieu);
        add("DELETE", "/lieux/{id}", Acces.ADMIN, false, refC::supprimerLieu);
        add("POST", "/sources", Acces.ADMIN, false, refC::creerSource);
        add("PUT", "/sources/{id}", Acces.ADMIN, false, refC::majSource);
        add("DELETE", "/sources/{id}", Acces.ADMIN, false, refC::supprimerSource);

        // ---- reservations & billets
        add("POST", "/reservations", Acces.CONNECTE, false, resC::reserver);
        add("GET", "/reservations/moi", Acces.CONNECTE, false, resC::mes);
        add("GET", "/reservations/{id}", Acces.CONNECTE, false, resC::obtenir);
        add("DELETE", "/reservations/{id}", Acces.CONNECTE, false, resC::annuler);
        add("PATCH", "/reservations/{id}/paiement", Acces.ORGANISATEUR, false, resC::majPaiement);
        add("POST", "/billets/scan", Acces.ORGANISATEUR, false, resC::scanner);

        // ---- volontariat
        add("GET", "/missions", Acces.OPTIONNEL, false, misC::listerPubliques);
        add("POST", "/missions", Acces.ORGANISATEUR, false, misC::creer);
        add("GET", "/missions/{id}", Acces.OPTIONNEL, false, misC::obtenir);
        add("PUT", "/missions/{id}", Acces.ORGANISATEUR, false, misC::modifier);
        add("DELETE", "/missions/{id}", Acces.ORGANISATEUR, false, misC::supprimer);
        add("POST", "/missions/{id}/candidatures", Acces.CONNECTE, false, misC::postuler);
        add("GET", "/candidatures/moi", Acces.CONNECTE, false, misC::mesCandidatures);
        add("DELETE", "/candidatures/{id}", Acces.CONNECTE, false, misC::retirer);
        add("PATCH", "/candidatures/{id}", Acces.ORGANISATEUR, false, misC::traiter);

        // ---- espace organisateur
        add("GET", "/organisateur/evenements", Acces.ORGANISATEUR, false, evC::mesEvenements);
        add("GET", "/organisateur/statistiques", Acces.ORGANISATEUR, false, admC::statistiquesOrganisateur);
        add("GET", "/organisateur/scans", Acces.ORGANISATEUR, false, resC::scansRecents);
        add("GET", "/organisateur/missions", Acces.ORGANISATEUR, false, misC::mesMissions);
        add("GET", "/organisateur/candidatures", Acces.ORGANISATEUR, false, misC::candidaturesRecues);

        // ---- statistiques publiques
        add("GET", "/statistiques/publiques", Acces.PUBLIC, false, admC::statistiquesPubliques);

        // ---- administration
        add("GET", "/admin/utilisateurs", Acces.ADMIN, false, admC::utilisateurs);
        add("PATCH", "/admin/utilisateurs/{id}", Acces.ADMIN, false, admC::modifierUtilisateur);
        add("GET", "/admin/statistiques", Acces.ADMIN, false, admC::statistiquesPlateforme);
        add("GET", "/admin/evenements", Acces.ADMIN, false, evC::listerAdmin);
        add("PATCH", "/admin/evenements/{id}/moderation", Acces.ADMIN, false, evC::moderer);
        add("GET", "/admin/reservations", Acces.ADMIN, false, resC::adminReservations);
    }

    private void add(String methode, String chemin, Acces acces, boolean limite, Handler h) {
        routes.add(new Route(methode, decouper(chemin), acces, limite, h));
    }

    private static String[] decouper(String chemin) {
        List<String> l = new ArrayList<>();
        for (String s : chemin.split("/")) {
            if (!s.isEmpty()) {
                l.add(s);
            }
        }
        return l.toArray(new String[0]);
    }

    // ------------------------------------------------------------------ point d'entree HTTP
    public void dispatcher(HttpExchange exchange) throws IOException {
        long debut = System.nanoTime();
        int statut = 500;
        try {
            entetesCommuns(exchange);
            String methode = exchange.getRequestMethod().toUpperCase();
            if (methode.equals("OPTIONS")) {
                exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
                exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Authorization,Content-Type");
                exchange.getResponseHeaders().set("Access-Control-Max-Age", "600");
                statut = 204;
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }
            Reponse r = traiter(methode, exchange);
            statut = r.statut();
            envoyer(exchange, r.statut(), r.corps());
        } catch (UnauthorizedException e) {
            statut = erreur(exchange, 401, e.getMessage());
        } catch (ForbiddenException e) {
            statut = erreur(exchange, 403, e.getMessage());
        } catch (ResourceNotFoundException e) {
            statut = erreur(exchange, 404, e.getMessage());
        } catch (ConflictException e) {
            statut = erreur(exchange, 409, e.getMessage());
        } catch (TooManyRequestsException e) {
            exchange.getResponseHeaders().set("Retry-After", "60");
            statut = erreur(exchange, 429, e.getMessage());
        } catch (MethodeNonAutorisee e) {
            statut = erreur(exchange, 405, e.getMessage());
        } catch (IllegalArgumentException e) {
            statut = erreur(exchange, 400, e.getMessage());
        } catch (Exception e) {
            e.printStackTrace();
            statut = erreur(exchange, 500, "Erreur interne du serveur.");
        } finally {
            System.out.printf("%s %s -> %d (%d ms)%n", exchange.getRequestMethod(), exchange.getRequestURI().getPath(),
                    statut, (System.nanoTime() - debut) / 1_000_000);
        }
    }

    private Reponse traiter(String methode, HttpExchange exchange) throws Exception {
        String[] segs = decouper(exchange.getRequestURI().getPath());
        Set<String> methodes = new LinkedHashSet<>();
        for (Route r : routes) {
            Map<String, String> params = correspond(r.segments(), segs);
            if (params == null) {
                continue;
            }
            if (!r.methode().equals(methode)) {
                methodes.add(r.methode());
                continue;
            }
            Ctx ctx = new Ctx(exchange, params);
            if (r.limite()) {
                RateLimiter.verifier("ip:" + String.join("/", r.segments()) + ":" + ctx.ip(),
                        AppConfig.RATE_LIMIT_AUTH * 3, AppConfig.RATE_LIMIT_FENETRE_SEC);
            }
            authentifier(r.acces(), ctx);
            Object res = r.handler().handle(ctx);
            return res instanceof Reponse rep ? rep : Reponse.ok(res);
        }
        if (!methodes.isEmpty()) {
            exchange.getResponseHeaders().set("Allow", String.join(",", methodes));
            throw new MethodeNonAutorisee("Methode non supportee : " + methode);
        }
        throw new ResourceNotFoundException("Route inconnue : " + exchange.getRequestURI().getPath());
    }

    private void authentifier(Acces acces, Ctx ctx) {
        if (acces == Acces.PUBLIC) {
            return;
        }
        String entete = ctx.entete("Authorization");
        if (acces == Acces.OPTIONNEL) {
            if (entete != null) {
                try {
                    ctx.utilisateur(auth.authentifier(entete));
                } catch (UnauthorizedException | ForbiddenException ignore) {
                    // session invalide : on traite la requete comme anonyme
                }
            }
            return;
        }
        Utilisateur u = auth.authentifier(entete); // 401 / 403 si absent, invalide ou compte suspendu
        if (acces == Acces.ORGANISATEUR && !u.peutOrganiser()) {
            throw new ForbiddenException("Acces reserve aux organisateurs.");
        }
        if (acces == Acces.ADMIN && !u.estAdmin()) {
            throw new ForbiddenException("Acces reserve aux administrateurs.");
        }
        ctx.utilisateur(u);
    }

    private static Map<String, String> correspond(String[] modele, String[] segs) {
        if (modele.length != segs.length) {
            return null;
        }
        Map<String, String> params = new HashMap<>();
        for (int i = 0; i < modele.length; i++) {
            if (modele[i].startsWith("{")) {
                params.put(modele[i].substring(1, modele[i].length() - 1), segs[i]);
            } else if (!modele[i].equals(segs[i])) {
                return null;
            }
        }
        return params;
    }

    // ------------------------------------------------------------------ reponses
    private static class MethodeNonAutorisee extends RuntimeException {
        MethodeNonAutorisee(String m) {
            super(m);
        }
    }

    private void entetesCommuns(HttpExchange exchange) {
        var h = exchange.getResponseHeaders();
        String origine = exchange.getRequestHeaders().getFirst("Origin");
        if (origine != null && AppConfig.CORS_ORIGINS.contains(origine)) {
            h.set("Access-Control-Allow-Origin", origine);
            h.set("Vary", "Origin");
        }
        h.set("X-Content-Type-Options", "nosniff");
        h.set("X-Frame-Options", "DENY");
        h.set("Cache-Control", "no-store");
        h.set("Referrer-Policy", "no-referrer");
    }

    private int erreur(HttpExchange exchange, int statut, String message) throws IOException {
        envoyer(exchange, statut, Map.of("erreur", message == null ? "Erreur" : message));
        return statut;
    }

    private void envoyer(HttpExchange exchange, int statut, Object corps) throws IOException {
        if (corps == null || statut == 204) {
            exchange.sendResponseHeaders(statut, -1);
            exchange.close();
            return;
        }
        byte[] octets = Json.GSON.toJson(corps).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        exchange.sendResponseHeaders(statut, octets.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(octets);
        }
    }
}
