package tn.enicarthage.agregateur_evenements.controller;

import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.http.Ctx;
import tn.enicarthage.agregateur_evenements.http.Reponse;
import tn.enicarthage.agregateur_evenements.service.ReferenceService;

public class RefController {

    private final ReferenceService s;

    public RefController(ReferenceService s) {
        this.s = s;
    }

    public Object categories(Ctx c) {
        return s.categories();
    }

    public Object lieux(Ctx c) {
        return s.lieux();
    }

    public Object sources(Ctx c) {
        return s.sources();
    }

    public Object creerCategorie(Ctx c) {
        return Reponse.cree(s.creerCategorie(c.corps(Requetes.Categorie.class)));
    }

    public Object majCategorie(Ctx c) {
        return s.majCategorie(c.id("id"), c.corps(Requetes.Categorie.class));
    }

    public Object supprimerCategorie(Ctx c) {
        s.supprimerCategorie(c.id("id"));
        return Reponse.vide();
    }

    public Object creerLieu(Ctx c) {
        return Reponse.cree(s.creerLieu(c.corps(Requetes.Lieu.class)));
    }

    public Object majLieu(Ctx c) {
        return s.majLieu(c.id("id"), c.corps(Requetes.Lieu.class));
    }

    public Object supprimerLieu(Ctx c) {
        s.supprimerLieu(c.id("id"));
        return Reponse.vide();
    }

    public Object creerSource(Ctx c) {
        return Reponse.cree(s.creerSource(c.corps(Requetes.Source.class)));
    }

    public Object majSource(Ctx c) {
        return s.majSource(c.id("id"), c.corps(Requetes.Source.class));
    }

    public Object supprimerSource(Ctx c) {
        s.supprimerSource(c.id("id"));
        return Reponse.vide();
    }
}
