-- EVENTN Tunisie : base de donnees MySQL / MariaDB
--
-- Ce fichier NE DETRUIT PLUS la base (l'ancienne version commencait par DROP DATABASE).
--
-- Le schema complet (tables, colonnes, index, cles etrangeres) est cree ET migre automatiquement,
-- sans perte de donnees, par le backend au demarrage : voir config/SchemaInitializer.java.
-- On peut aussi l'executer seul :   java -cp target/agregateur_evenements-1.0-SNAPSHOT.jar tn.enicarthage.agregateur_evenements.config.DatabaseConnection
--
-- Il suffit donc de creer la base vide (ou de laisser le backend le faire) :
CREATE DATABASE IF NOT EXISTS agregateur_evenements
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

-- Tables d'origine conservees et completees : utilisateur, session_token, source, categorie, lieu, evenement.
-- Tables ajoutees : jeton_securite, reservation, billet, scan_billet, mission, candidature.
-- Voir README.md (section "Base de donnees") pour le detail.
