package tn.enicarthage.agregateur_evenements.http;

import com.google.gson.JsonParseException;
import com.sun.net.httpserver.HttpExchange;
import tn.enicarthage.agregateur_evenements.exception.ForbiddenException;
import tn.enicarthage.agregateur_evenements.model.Utilisateur;
import tn.enicarthage.agregateur_evenements.util.Json;

import java.io.IOException;
import java.io.InputStream;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.time.format.DateTimeParseException;
import java.util.HashMap;
import java.util.Map;

/** Contexte d'une requete : parametres d'URL, query string, corps JSON et utilisateur authentifie. */
public final class Ctx {

    private static final int TAILLE_MAX = 1_000_000;

    private final HttpExchange exchange;
    private final Map<String, String> params;
    private final Map<String, String> query;
    private Utilisateur utilisateur;

    public Ctx(HttpExchange exchange, Map<String, String> params) {
        this.exchange = exchange;
        this.params = params;
        this.query = parserQuery(exchange.getRequestURI().getRawQuery());
    }

    public void utilisateur(Utilisateur u) {
        this.utilisateur = u;
    }

    /** Utilisateur connecte (garanti non null sur les routes protegees). */
    public Utilisateur utilisateur() {
        if (utilisateur == null) {
            throw new ForbiddenException("Authentification requise.");
        }
        return utilisateur;
    }

    /** Utilisateur connecte ou null (routes publiques a contenu personnalise). */
    public Utilisateur utilisateurOptionnel() {
        return utilisateur;
    }

    public Map<String, String> query() {
        return query;
    }

    public int id(String nom) {
        try {
            return Integer.parseInt(params.get(nom));
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Identifiant invalide : " + params.get(nom));
        }
    }

    public Integer entierQuery(String nom) {
        String v = query.get(nom);
        if (v == null || v.isBlank()) {
            return null;
        }
        try {
            return Integer.parseInt(v.trim());
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException(nom + " invalide.");
        }
    }

    public String ip() {
        return exchange.getRemoteAddress().getAddress().getHostAddress();
    }

    public String entete(String nom) {
        return exchange.getRequestHeaders().getFirst(nom);
    }

    public <T> T corps(Class<T> type) {
        try (InputStream in = exchange.getRequestBody()) {
            byte[] octets = in.readNBytes(TAILLE_MAX + 1);
            if (octets.length > TAILLE_MAX) {
                throw new IllegalArgumentException("Corps de la requete trop volumineux.");
            }
            String corps = new String(octets, StandardCharsets.UTF_8);
            if (corps.isBlank()) {
                throw new IllegalArgumentException("Corps de la requete vide.");
            }
            T valeur = Json.GSON.fromJson(corps, type);
            if (valeur == null) {
                throw new IllegalArgumentException("Corps de la requete vide.");
            }
            return valeur;
        } catch (JsonParseException | DateTimeParseException e) {
            throw new IllegalArgumentException("JSON invalide.");
        } catch (IOException e) {
            throw new IllegalArgumentException("Lecture de la requete impossible.");
        }
    }

    private static Map<String, String> parserQuery(String brut) {
        Map<String, String> m = new HashMap<>();
        if (brut == null || brut.isEmpty()) {
            return m;
        }
        for (String paire : brut.split("&")) {
            int i = paire.indexOf('=');
            String k = i < 0 ? paire : paire.substring(0, i);
            String v = i < 0 ? "" : paire.substring(i + 1);
            m.put(URLDecoder.decode(k, StandardCharsets.UTF_8), URLDecoder.decode(v, StandardCharsets.UTF_8));
        }
        return m;
    }
}
