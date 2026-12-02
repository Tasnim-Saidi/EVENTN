package tn.enicarthage.agregateur_evenements.controller;

import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.http.Ctx;
import tn.enicarthage.agregateur_evenements.http.Reponse;
import tn.enicarthage.agregateur_evenements.service.ReservationService;

public class ReservationController {

    private final ReservationService s;

    public ReservationController(ReservationService s) {
        this.s = s;
    }

    public Object reserver(Ctx c) {
        return Reponse.cree(s.reserver(c.utilisateur(), c.corps(Requetes.Reservation.class)));
    }

    public Object mes(Ctx c) {
        return s.mesReservations(c.utilisateur());
    }

    public Object obtenir(Ctx c) {
        return s.obtenir(c.utilisateur(), c.id("id"));
    }

    public Object annuler(Ctx c) {
        s.annuler(c.utilisateur(), c.id("id"));
        return Reponse.vide();
    }

    public Object majPaiement(Ctx c) {
        return s.majPaiement(c.utilisateur(), c.id("id"), c.corps(Requetes.Paiement.class));
    }

    public Object scanner(Ctx c) {
        return s.scanner(c.utilisateur(), c.corps(Requetes.Scan.class));
    }

    public Object scansRecents(Ctx c) {
        Integer limite = c.entierQuery("limite");
        return s.scansRecents(c.utilisateur(), limite == null ? 20 : limite);
    }

    public Object adminReservations(Ctx c) {
        Integer page = c.entierQuery("page");
        Integer taille = c.entierQuery("taille");
        return s.pageAdmin(c.query().get("statut"), page == null ? 1 : page, taille == null ? 20 : taille);
    }
}
