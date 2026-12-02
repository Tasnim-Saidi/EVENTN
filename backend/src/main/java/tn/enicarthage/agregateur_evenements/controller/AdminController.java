package tn.enicarthage.agregateur_evenements.controller;

import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.http.Ctx;
import tn.enicarthage.agregateur_evenements.service.AdminService;

/** Administration, statistiques organisateur et statistiques publiques. */
public class AdminController {

    private final AdminService s;

    public AdminController(AdminService s) {
        this.s = s;
    }

    public Object utilisateurs(Ctx c) {
        return s.utilisateurs(c.query());
    }

    public Object modifierUtilisateur(Ctx c) {
        return s.modifier(c.utilisateur(), c.id("id"), c.corps(Requetes.AdminUtilisateur.class));
    }

    public Object statistiquesPlateforme(Ctx c) {
        return s.statistiquesPlateforme();
    }

    public Object statistiquesOrganisateur(Ctx c) {
        return s.statistiquesOrganisateur(c.utilisateur());
    }

    public Object statistiquesPubliques(Ctx c) {
        return s.statistiquesPubliques();
    }
}
