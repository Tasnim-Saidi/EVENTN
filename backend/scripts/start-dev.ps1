# Demarre le backend en developpement (adapter les valeurs). Usage : .\scripts\start-dev.ps1
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-22.0.2.9-hotspot"   # JDK 22 requis
$env:ADMIN_EMAIL = "admin@exemple.tn"
$env:ADMIN_PASSWORD = "ChangezMoi123"          # a changer
$env:QR_SECRET = "remplacez-par-une-longue-chaine-aleatoire"
# $env:DB_PASSWORD = "..."                      # si votre MySQL a un mot de passe root
mvn -q package -DskipTests
& "$env:JAVA_HOME\bin\java.exe" -jar target/agregateur_evenements-1.0-SNAPSHOT.jar
