package tn.enicarthage.agregateur_evenements.util;

import tn.enicarthage.agregateur_evenements.exception.TooManyRequestsException;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;

/** Limiteur a fenetre glissante, en memoire (une instance de serveur). */
public final class RateLimiter {

    private static final ConcurrentHashMap<String, Deque<Long>> HISTORIQUE = new ConcurrentHashMap<>();

    private RateLimiter() {
    }

    public static void verifier(String cle, int max, int fenetreSecondes) {
        long maintenant = System.currentTimeMillis();
        long limite = maintenant - fenetreSecondes * 1000L;
        Deque<Long> q = HISTORIQUE.computeIfAbsent(cle, k -> new ArrayDeque<>());
        synchronized (q) {
            while (!q.isEmpty() && q.peekFirst() < limite) {
                q.pollFirst();
            }
            if (q.size() >= max) {
                throw new TooManyRequestsException("Trop de tentatives. Reessayez dans quelques minutes.");
            }
            q.addLast(maintenant);
        }
        if (HISTORIQUE.size() > 10_000) {
            HISTORIQUE.entrySet().removeIf(e -> e.getValue().isEmpty());
        }
    }
}
