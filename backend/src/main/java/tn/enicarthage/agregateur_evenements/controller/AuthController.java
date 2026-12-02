package tn.enicarthage.agregateur_evenements.controller;

import tn.enicarthage.agregateur_evenements.dto.Reponses;
import tn.enicarthage.agregateur_evenements.dto.Requetes;
import tn.enicarthage.agregateur_evenements.http.Ctx;
import tn.enicarthage.agregateur_evenements.http.Reponse;
import tn.enicarthage.agregateur_evenements.model.Utilisateur;
import tn.enicarthage.agregateur_evenements.service.AuthService;

public class AuthController {

    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    public Object inscrire(Ctx c) {
        return Reponse.cree(service.inscrire(c.corps(Requetes.Inscription.class)));
    }

    public Object connecter(Ctx c) {
        return service.connecter(c.corps(Requetes.Connexion.class));
    }

    public Object deconnecter(Ctx c) {
        service.deconnecter(c.entete("Authorization"));
        return Reponse.vide();
    }

    public Object moi(Ctx c) {
        return service.moi(c.utilisateur());
    }

    public Object majProfil(Ctx c) {
        return service.majProfil(c.utilisateur(), c.corps(Requetes.Profil.class));
    }

    public Object changerMotDePasse(Ctx c) {
        service.changerMotDePasse(c.utilisateur(), c.corps(Requetes.ChangementMotDePasse.class));
        return new Reponses.Message("Mot de passe modifie.");
    }

    public Object devenirOrganisateur(Ctx c) {
        Utilisateur u = c.utilisateur();
        return service.devenirOrganisateur(u);
    }

    public Object motDePasseOublie(Ctx c) {
        service.motDePasseOublie(c.corps(Requetes.Email.class).email());
        return new Reponses.Message("Si un compte existe pour cette adresse, un e-mail de reinitialisation vient d'etre envoye.");
    }

    public Object reinitialiser(Ctx c) {
        service.reinitialiser(c.corps(Requetes.Reinitialisation.class));
        return new Reponses.Message("Mot de passe modifie. Vous pouvez vous connecter.");
    }

    public Object verifierEmail(Ctx c) {
        service.verifierEmail(c.corps(Requetes.Jeton.class).token());
        return new Reponses.Message("Adresse e-mail confirmee.");
    }

    public Object renvoyerVerification(Ctx c) {
        service.renvoyerVerification(c.utilisateur());
        return new Reponses.Message("E-mail de confirmation envoye.");
    }
}
