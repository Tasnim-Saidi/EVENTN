package tn.enicarthage.agregateur_evenements;

import tn.enicarthage.agregateur_evenements.config.AppConfig;
import tn.enicarthage.agregateur_evenements.config.SchemaInitializer;

import java.io.IOException;

public class Main {

    public static void main(String[] args) {
        try {
            SchemaInitializer.initialiser(); // cree / migre le schema sans toucher aux donnees existantes
            System.out.println("Base de donnees prete (" + AppConfig.DB_HOST + ":" + AppConfig.DB_PORT + "/" + AppConfig.DB_NAME + ").");
        } catch (Exception e) {
            System.out.println("Erreur de base de donnees : " + e.getMessage());
            System.out.println("Verifiez que MySQL est demarre et que DB_HOST / DB_PORT / DB_USER / DB_PASSWORD sont corrects.");
            return;
        }
        if ("dev-only-qr-secret-change-me".equals(AppConfig.QR_SECRET)) {
            System.out.println("[securite] QR_SECRET n'est pas defini : secret de developpement utilise. A definir en production.");
        }
        try {
            ApiServer serveur = new ApiServer(AppConfig.PORT);
            serveur.demarrer();
            System.out.println("Serveur HTTP demarre sur http://localhost:" + AppConfig.PORT);
            System.out.println("Test : GET http://localhost:" + AppConfig.PORT + "/sante");
        } catch (IOException e) {
            System.out.println("Impossible de demarrer le serveur : " + e.getMessage());
        }
    }
}
