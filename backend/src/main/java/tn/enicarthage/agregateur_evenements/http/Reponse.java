package tn.enicarthage.agregateur_evenements.http;

/** Reponse HTTP : statut + corps (objet serialise en JSON, ou null). */
public record Reponse(int statut, Object corps) {

    public static Reponse ok(Object corps) {
        return new Reponse(200, corps);
    }

    public static Reponse cree(Object corps) {
        return new Reponse(201, corps);
    }

    public static Reponse vide() {
        return new Reponse(204, null);
    }
}
