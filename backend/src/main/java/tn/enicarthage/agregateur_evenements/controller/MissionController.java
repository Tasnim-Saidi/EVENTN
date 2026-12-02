package tn.enicarthage.agregateur_evenements.controller;

import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.http.Ctx;
import tn.enicarthage.agregateur_evenements.http.Reponse;
import tn.enicarthage.agregateur_evenements.service.MissionService;

public class MissionController {

    private final MissionService s;

    public MissionController(MissionService s) {
        this.s = s;
    }

    public Object listerPubliques(Ctx c) {
        return s.listerPubliques(c.utilisateurOptionnel(), c.entierQuery("evenementId"));
    }

    public Object obtenir(Ctx c) {
        return s.obtenir(c.utilisateurOptionnel(), c.id("id"));
    }

    public Object mesMissions(Ctx c) {
        return s.listerOrganisateur(c.utilisateur());
    }

    public Object creer(Ctx c) {
        return Reponse.cree(s.creer(c.utilisateur(), c.corps(Requetes.Mission.class)));
    }

    public Object modifier(Ctx c) {
        return s.modifier(c.utilisateur(), c.id("id"), c.corps(Requetes.Mission.class));
    }

    public Object supprimer(Ctx c) {
        s.supprimer(c.utilisateur(), c.id("id"));
        return Reponse.vide();
    }

    // ---- candidatures
    public Object postuler(Ctx c) {
        return Reponse.cree(s.postuler(c.utilisateur(), c.id("id"), c.corps(Requetes.Candidature.class)));
    }

    public Object mesCandidatures(Ctx c) {
        return s.mesCandidatures(c.utilisateur());
    }

    public Object retirer(Ctx c) {
        s.retirer(c.utilisateur(), c.id("id"));
        return Reponse.vide();
    }

    public Object candidaturesRecues(Ctx c) {
        return s.candidaturesRecues(c.utilisateur(), c.query().get("statut"));
    }

    public Object traiter(Ctx c) {
        return s.traiter(c.utilisateur(), c.id("id"), c.corps(Requetes.CandidatureMaj.class));
    }
}
