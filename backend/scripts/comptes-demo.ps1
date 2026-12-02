# Cree / reinitialise un compte de demonstration par role (mots de passe forts regeneres a chaque execution)
# et une activite realiste. Les identifiants sont ecrits dans COMPTES_DEMO.local.md (local, ignore par git).
# Usage (depuis la racine du backend) : .\scripts\comptes-demo.ps1
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-22.0.2.9-hotspot"   # JDK 22 requis
if (-not (Test-Path "target/agregateur_evenements-1.0-SNAPSHOT.jar")) { mvn -q package -DskipTests }
& "$env:JAVA_HOME\bin\java.exe" -cp target/agregateur_evenements-1.0-SNAPSHOT.jar tn.enicarthage.agregateur_evenements.config.ComptesDemo
