package tn.enicarthage.agregateur_evenements.service;

import tn.enicarthage.agregateur_evenements.dao.SessionTokenDAO;
import tn.enicarthage.agregateur_evenements.dao.Sql;
import tn.enicarthage.agregateur_evenements.dao.StatsDAO;
import tn.enicarthage.agregateur_evenements.dao.UtilisateurDAO;
import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.exception.ConflictException;
import tn.enicarthage.agregateur_evenements.exception.ResourceNotFoundException;
import tn.enicarthage.agregateur_evenements.model.Role;
import tn.enicarthage.agregateur_evenements.model.Utilisateur;

import java.util.Map;
import java.util.Set;

/** Administration de la plateforme + statistiques. */
public class AdminService {

    private final UtilisateurDAO utilisateurs = new UtilisateurDAO();
    private final SessionTokenDAO sessions = new SessionTokenDAO();
    private final StatsDAO stats = new StatsDAO();

    public Reponses.Page<Reponses.Utilisateur> utilisateurs(Map<String, String> q) {
        int page = Math.max(1, parse(q.get("page"), 1));
        int taille = Math.max(1, Math.min(200, parse(q.get("taille"), 20)));
        return Sql.avec(c -> {
            long total = utilisateurs.compter(c, q.get("q"), q.get("role"), q.get("statut"));
            var liste = utilisateurs.lister(c, q.get("q"), q.get("role"), q.get("statut"), taille, (page - 1) * taille)
                    .stream().map(Reponses.Utilisateur::de).toList();
            return new Reponses.Page<>(liste, page, taille, total, (int) Math.max(1, Math.ceil(total / (double) taille)));
        });
    }

    /** Role, suspension / reactivation, verification d'organisateur. Un admin ne peut pas se retirer ses propres droits. */
    public Reponses.Utilisateur modifier(Utilisateur admin, int id, Requetes.AdminUtilisateur r) {
        if (r == null || (r.role() == null && r.statut() == null && r.organisateurVerifie() == null)) {
            throw new IllegalArgumentException("Aucune modification demandee.");
        }
        Role role = r.role() == null ? null : Role.de(r.role());
        String statut = r.statut() == null ? null : r.statut().trim().toUpperCase();
        if (statut != null && !Set.of("ACTIF", "SUSPENDU").contains(statut)) {
            throw new IllegalArgumentException("statut doit valoir ACTIF ou SUSPENDU.");
        }
        return Sql.transaction(c -> {
            Utilisateur cible = utilisateurs.trouverParId(c, id);
            if (cible == null) {
                throw new ResourceNotFoundException("Utilisateur introuvable.");
            }
            if (cible.id() == admin.id() && ((role != null && role != Role.ADMIN) || "SUSPENDU".equals(statut))) {
                throw new ConflictException("Vous ne pouvez pas retirer vos propres droits ni suspendre votre compte.");
            }
            if (role != null && role != cible.role()) {
                if (cible.role() == Role.ADMIN && utilisateurs.compterAdminsActifs(c) <= 1) {
                    throw new ConflictException("Il doit rester au moins un administrateur actif.");
                }
                utilisateurs.majRole(c, id, role);
            }
            if (statut != null && !statut.equals(cible.statut())) {
                utilisateurs.majStatut(c, id, statut);
                if ("SUSPENDU".equals(statut)) {
                    sessions.supprimerParUtilisateur(c, id); // deconnexion immediate
                }
            }
            if (r.organisateurVerifie() != null) {
                utilisateurs.majVerifie(c, id, r.organisateurVerifie());
            }
            return Reponses.Utilisateur.de(utilisateurs.trouverParId(c, id));
        });
    }

    public Map<String, Object> statistiquesPlateforme() {
        return Sql.avec(stats::admin);
    }

    public Map<String, Object> statistiquesOrganisateur(Utilisateur u) {
        return Sql.avec(c -> stats.organisateur(c, u.id()));
    }

    public Map<String, Object> statistiquesPubliques() {
        return Sql.avec(stats::publiques);
    }

    private static int parse(String v, int defaut) {
        try {
            return v == null || v.isBlank() ? defaut : Integer.parseInt(v.trim());
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Parametre numerique invalide.");
        }
    }
}
