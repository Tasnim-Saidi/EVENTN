package tn.enicarthage.agregateur_evenements.service;

import tn.enicarthage.agregateur_evenements.dao.CandidatureDAO;
import tn.enicarthage.agregateur_evenements.dao.EvenementDAO;
import tn.enicarthage.agregateur_evenements.dao.MissionDAO;
import tn.enicarthage.agregateur_evenements.dao.Sql;
import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.exception.ConflictException;
import tn.enicarthage.agregateur_evenements.exception.ForbiddenException;
import tn.enicarthage.agregateur_evenements.exception.ResourceNotFoundException;
import tn.enicarthage.agregateur_evenements.model.Utilisateur;
import tn.enicarthage.agregateur_evenements.util.Valid;

import java.sql.Connection;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/** Missions de volontariat et candidatures. */
public class MissionService {

    private final MissionDAO missions = new MissionDAO();
    private final CandidatureDAO candidatures = new CandidatureDAO();
    private final EvenementDAO evenements = new EvenementDAO();

    // ------------------------------------------------------------------ missions
    /** Missions ouvertes des evenements publies (le viewer, s'il est connecte, voit l'etat de sa candidature). */
    public List<Reponses.Mission> listerPubliques(Utilisateur viewer, Integer evenementId) {
        return Sql.avec(c -> missions.lister(c, viewer == null ? 0 : viewer.id(), evenementId, null, true, true));
    }

    public List<Reponses.Mission> listerOrganisateur(Utilisateur u) {
        return Sql.avec(c -> missions.lister(c, u.id(), null, u.estAdmin() ? null : u.id(), false, false));
    }

    public Reponses.Mission obtenir(Utilisateur viewer, int id) {
        return Sql.avec(c -> {
            Reponses.Mission m = missions.trouver(c, id, viewer == null ? 0 : viewer.id());
            if (m == null) {
                throw new ResourceNotFoundException("Mission introuvable.");
            }
            return m;
        });
    }

    public Reponses.Mission creer(Utilisateur u, Requetes.Mission r) {
        valider(r);
        if (r.evenementId() == null) {
            throw new IllegalArgumentException("evenementId est obligatoire.");
        }
        return Sql.transaction(c -> {
            EvenementService.proprietaire(u, evenements.trouverParId(c, r.evenementId()));
            int id = missions.creer(c, r, quota(r), icone(r));
            return missions.trouver(c, id, u.id());
        });
    }

    public Reponses.Mission modifier(Utilisateur u, int id, Requetes.Mission r) {
        valider(r);
        String statut = r.statut() == null || r.statut().isBlank() ? "OUVERTE" : r.statut().toUpperCase();
        if (!Set.of("OUVERTE", "FERMEE").contains(statut)) {
            throw new IllegalArgumentException("statut doit valoir OUVERTE ou FERMEE.");
        }
        return Sql.transaction(c -> {
            possede(c, u, id);
            Reponses.Mission m = missions.verrouiller(c, id);
            if (quota(r) < m.inscrits()) {
                throw new ConflictException("Le quota ne peut pas etre inferieur aux " + m.inscrits() + " benevoles deja acceptes.");
            }
            missions.modifier(c, id, r, quota(r), icone(r), statut);
            return missions.trouver(c, id, u.id());
        });
    }

    public void supprimer(Utilisateur u, int id) {
        Sql.transaction(c -> {
            possede(c, u, id);
            missions.supprimer(c, id);
            return null;
        });
    }

    // ------------------------------------------------------------------ candidatures (benevole)
    public Reponses.Candidature postuler(Utilisateur u, int missionId, Requetes.Candidature r) {
        if (r == null) {
            throw new IllegalArgumentException("Donnees manquantes.");
        }
        String etab = Valid.texte(r.etablissement(), "L'etablissement", 1, 200);
        String dispo = Valid.texte(r.disponibilite(), "La disponibilite", 1, 100);
        List<String> comp = new ArrayList<>();
        if (r.competences() != null) {
            for (String k : r.competences()) {
                if (k != null && !k.isBlank()) {
                    comp.add(Valid.texte(k, "Une competence", 1, 60));
                }
            }
        }
        if (comp.size() > 10) {
            throw new IllegalArgumentException("10 competences maximum.");
        }
        return Sql.transaction(c -> {
            Reponses.Mission m = missions.verrouiller(c, missionId);
            if (m == null) {
                throw new ResourceNotFoundException("Mission introuvable.");
            }
            Reponses.Evenement ev = evenements.trouverParId(c, m.evenementId());
            boolean visible = ev.publie() && "APPROUVE".equals(ev.moderation());
            if (!visible) {
                throw new ResourceNotFoundException("Mission introuvable.");
            }
            LocalDateTime fin = ev.dateFin() != null ? ev.dateFin() : ev.dateDebut().plusHours(6);
            if (!"OUVERTE".equals(m.statut()) || fin.isBefore(LocalDateTime.now())) {
                throw new ConflictException("Cette mission n'accepte plus de candidatures.");
            }
            if (candidatures.existe(c, missionId, u.id())) {
                throw new ConflictException("Vous avez deja postule a cette mission.");
            }
            if (m.restantes() <= 0) {
                throw new ConflictException("Cette mission est complete.");
            }
            int id = candidatures.creer(c, missionId, u.id(), etab, comp, dispo);
            return candidatures.trouver(c, id);
        });
    }

    public List<Reponses.Candidature> mesCandidatures(Utilisateur u) {
        return Sql.avec(c -> candidatures.listerUtilisateur(c, u.id()));
    }

    public void retirer(Utilisateur u, int id) {
        Sql.transaction(c -> {
            Integer proprio = candidatures.utilisateurDe(c, id);
            if (proprio == null || (!u.estAdmin() && proprio != u.id())) {
                throw new ResourceNotFoundException("Candidature introuvable.");
            }
            candidatures.supprimer(c, id);
            return null;
        });
    }

    // ------------------------------------------------------------------ candidatures (organisateur)
    public List<Reponses.Candidature> candidaturesRecues(Utilisateur u, String statut) {
        String s = statut == null || statut.isBlank() ? null : statut.toUpperCase();
        if (s != null && !Set.of("EN_ATTENTE", "ACCEPTEE", "REFUSEE").contains(s)) {
            throw new IllegalArgumentException("statut invalide.");
        }
        return Sql.avec(c -> candidatures.listerOrganisateur(c, u.estAdmin() ? null : u.id(), s));
    }

    /**
     * Accepte / refuse une candidature et/ou la reaffecte a une autre mission. L'acceptation verifie le quota
     * sous verrou de la mission : le nombre de benevoles acceptes ne depasse jamais la capacite.
     */
    public Reponses.Candidature traiter(Utilisateur u, int id, Requetes.CandidatureMaj r) {
        if (r == null || (r.statut() == null && r.missionId() == null)) {
            throw new IllegalArgumentException("statut ou missionId est obligatoire.");
        }
        String statut = r.statut() == null ? null : r.statut().trim().toUpperCase();
        if (statut != null && !Set.of("ACCEPTEE", "REFUSEE").contains(statut)) {
            throw new IllegalArgumentException("statut doit valoir ACCEPTEE ou REFUSEE.");
        }
        return Sql.transaction(c -> {
            Reponses.Candidature cand = candidatures.trouver(c, id);
            if (cand == null) {
                throw new ResourceNotFoundException("Candidature introuvable.");
            }
            int missionId = cand.missionId();
            possede(c, u, missionId);

            if (r.missionId() != null && r.missionId() != missionId) {
                if (!"EN_ATTENTE".equals(cand.statut())) {
                    throw new ConflictException("Seule une candidature en attente peut etre reaffectee.");
                }
                possede(c, u, r.missionId()); // la mission cible doit aussi appartenir a l'organisateur
                if (candidatures.existe(c, r.missionId(), cand.utilisateurId())) {
                    throw new ConflictException("Ce candidat a deja une candidature pour cette mission.");
                }
                candidatures.majMission(c, id, r.missionId());
                missionId = r.missionId();
            }
            if (statut != null) {
                if ("ACCEPTEE".equals(statut) && !"ACCEPTEE".equals(cand.statut())) {
                    Reponses.Mission m = missions.verrouiller(c, missionId);
                    if (candidatures.accepteesPour(c, missionId) >= m.quota()) {
                        throw new ConflictException("La mission est deja complete.");
                    }
                }
                candidatures.majStatut(c, id, statut);
            }
            return candidatures.trouver(c, id);
        });
    }

    // ------------------------------------------------------------------ utilitaires
    private void possede(Connection c, Utilisateur u, int missionId) {
        Integer proprio = missions.proprietaire(c, missionId);
        if (proprio == null) {
            throw new ResourceNotFoundException("Mission introuvable.");
        }
        if (!u.estAdmin() && proprio != u.id()) {
            throw new ForbiddenException("Cette mission ne vous appartient pas.");
        }
    }

    private int quota(Requetes.Mission r) {
        if (r.quota() == null || r.quota() < 1 || r.quota() > 10_000) {
            throw new IllegalArgumentException("Le quota doit etre compris entre 1 et 10 000.");
        }
        return r.quota();
    }

    private String icone(Requetes.Mission r) {
        String i = r.icone() == null || r.icone().isBlank() ? "volunteer_activism" : r.icone().trim();
        if (!i.matches("[a-z0-9_]{1,50}")) {
            throw new IllegalArgumentException("Icone invalide.");
        }
        return i;
    }

    private void valider(Requetes.Mission r) {
        if (r == null) {
            throw new IllegalArgumentException("Donnees manquantes.");
        }
        Valid.texte(r.titre(), "Le titre", 1, 200);
        Valid.texteOptionnel(r.description(), "La description", 2000);
        Valid.texteOptionnel(r.lieu(), "Le lieu", 200);
        Valid.texteOptionnel(r.avantage(), "L'avantage", 200);
        quota(r);
    }
}
