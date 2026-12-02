package tn.enicarthage.agregateur_evenements.controller;

import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.http.Ctx;
import tn.enicarthage.agregateur_evenements.http.Reponse;
import tn.enicarthage.agregateur_evenements.service.EvenementService;
import tn.enicarthage.agregateur_evenements.service.ReservationService;

public class EvenementController {

    private final EvenementService service;
    private final ReservationService reservations;

    public EvenementController(EvenementService service, ReservationService reservations) {
        this.service = service;
        this.reservations = reservations;
    }

    public Object lister(Ctx c) {
        return service.lister(c.query());
    }

    public Object obtenir(Ctx c) {
        return service.obtenir(c.id("id"), c.utilisateurOptionnel());
    }

    public Object creer(Ctx c) {
        return Reponse.cree(service.creer(c.utilisateur(), c.corps(Requetes.Evenement.class)));
    }

    public Object modifier(Ctx c) {
        return service.modifier(c.utilisateur(), c.id("id"), c.corps(Requetes.Evenement.class));
    }

    public Object supprimer(Ctx c) {
        service.supprimer(c.utilisateur(), c.id("id"));
        return Reponse.vide();
    }

    public Object publier(Ctx c) {
        Requetes.Publication p = c.corps(Requetes.Publication.class);
        if (p.publie() == null) {
            throw new IllegalArgumentException("publie (true/false) est obligatoire.");
        }
        return service.publier(c.utilisateur(), c.id("id"), p.publie());
    }

    public Object mesEvenements(Ctx c) {
        return service.listerOrganisateur(c.utilisateur(), c.query());
    }

    public Object reservationsEvenement(Ctx c) {
        return reservations.reservationsEvenement(c.utilisateur(), c.id("id"));
    }

    // ---- administration
    public Object listerAdmin(Ctx c) {
        return service.listerAdmin(c.query());
    }

    public Object moderer(Ctx c) {
        return service.moderer(c.id("id"), c.corps(Requetes.Moderation.class).decision());
    }
}
