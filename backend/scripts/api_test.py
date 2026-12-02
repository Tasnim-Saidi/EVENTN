#!/usr/bin/env python3
"""
Tests d'integration de bout en bout de l'API EVENTN (backend demarre sur http://localhost:8081).

  ADMIN_EMAIL=admin@eventn.test ADMIN_PASSWORD=Admin12345 python scripts/api_test.py [chemin/server.log]

Le journal du serveur sert a lire les liens d'e-mail (mode console : MAIL_HOST non defini).
Chaque execution cree ses propres comptes (suffixe aleatoire) : le script peut etre relance.
"""
import json, os, re, sys, threading, time, urllib.request, urllib.error, uuid
from datetime import datetime, timedelta

BASE = os.environ.get("API", "http://localhost:8081")
LOG = sys.argv[1] if len(sys.argv) > 1 else None
ADMIN = (os.environ.get("ADMIN_EMAIL", "admin@eventn.test"), os.environ.get("ADMIN_PASSWORD", "Admin12345"))
SUF = uuid.uuid4().hex[:6]
PWD = "Motdepasse1"
OK, KO = 0, 0


def call(method, path, body=None, token=None):
    req = urllib.request.Request(BASE + path, method=method)
    if body is not None:
        req.data = json.dumps(body).encode()
        req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", "Bearer " + token)
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read().decode()
            return r.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as e:
        raw = e.read().decode()
        try:
            return e.code, json.loads(raw)
        except Exception:
            return e.code, raw


def check(nom, cond, detail=""):
    global OK, KO
    if cond:
        OK += 1
        print(f"  [OK]   {nom}")
    else:
        KO += 1
        print(f"  [FAIL] {nom}  {detail}")


def section(t):
    print(f"\n== {t}")


def login(email, pwd=PWD):
    s, d = call("POST", "/auth/connexion", {"email": email, "motDePasse": pwd})
    return s, d


def inscrire(prefix, role=None):
    email = f"{prefix}.{SUF}@test.tn"
    body = {"nom": prefix.capitalize() + " Test", "email": email, "motDePasse": PWD}
    if role:
        body["role"] = role
    s, d = call("POST", "/auth/inscription", body)
    assert s == 201, (s, d)
    s, d = login(email)
    assert s == 200, (s, d)
    return email, d["token"], d["utilisateur"]


def dans(jours, h=20):
    return (datetime.now() + timedelta(days=jours)).replace(hour=h, minute=0, second=0, microsecond=0).strftime("%Y-%m-%dT%H:%M:%S")


def lien_dans_log(motif, apres):
    if not LOG:
        return None
    time.sleep(0.6)
    txt = open(LOG, encoding="utf-8", errors="ignore").read()
    m = re.findall(motif + r"\?token=([0-9a-f]{64})", txt[apres:])
    return m[-1] if m else None


def taille_log():
    return len(open(LOG, encoding="utf-8", errors="ignore").read()) if LOG else 0


# --------------------------------------------------------------------------------------------
section("1. Public : sante, evenements, filtres, references")
s, d = call("GET", "/sante"); check("GET /sante", s == 200)
s, d = call("GET", "/evenements?taille=5&page=1&tri=prix")
check("GET /evenements : enveloppe paginee", s == 200 and {"elements", "page", "taille", "total", "totalPages"} <= set(d), d)
check("taille=5 respectee", len(d["elements"]) <= 5)
prix = [e["prix"] for e in d["elements"]]
check("tri=prix croissant", prix == sorted(prix), prix)
e0 = d["elements"][0]
check("evenement enrichi (lieu GPS, categorie, capacite)", e0["lieu"]["latitude"] and e0["categorie"]["nom"] and e0["capacite"] > 0, e0)
s, d = call("GET", "/evenements?gratuit=true"); check("filtre gratuit", all(e["prix"] == 0 for e in d["elements"]) and d["total"] >= 1)
s, d = call("GET", "/evenements?q=hackathon"); check("recherche q=hackathon", d["total"] >= 1 and all("hackathon" in (e["titre"] + (e["description"] or "")).lower() for e in d["elements"]))
s, d = call("GET", "/evenements?q=%25"); check("LIKE : le caractere % est echappe", d["total"] == 0, d["total"])
s, d = call("GET", "/evenements?region=sud"); check("filtre region", d["total"] >= 1 and all(e["lieu"]["region"] == "sud" for e in d["elements"]))
s, d = call("GET", "/evenements?prixMax=abc"); check("parametre invalide -> 400", s == 400)
s, d = call("GET", "/evenements/999999"); check("evenement inexistant -> 404", s == 404)
for p in ("categories", "lieux", "sources"):
    s, d = call("GET", "/" + p); check(f"GET /{p}", s == 200 and len(d) >= 1)
s, d = call("GET", "/lieux"); check("lieux avec latitude/longitude", all("latitude" in l for l in d))
s, d = call("GET", "/statistiques/publiques"); check("statistiques publiques", s == 200 and d["evenements"] >= 1, d)
s, d = call("DELETE", "/sante"); check("methode non supportee -> 405", s == 405)

# --------------------------------------------------------------------------------------------
section("2. Authentification et securite")
s, d = call("POST", "/auth/inscription", {"nom": "X", "email": "pas-un-email", "motDePasse": PWD}); check("email invalide -> 400", s == 400)
s, d = call("POST", "/auth/inscription", {"nom": "X", "email": f"w.{SUF}@test.tn", "motDePasse": "abc"}); check("mot de passe faible -> 400", s == 400)
s, d = call("POST", "/auth/inscription", {"nom": "X", "email": f"a.{SUF}@test.tn", "motDePasse": PWD, "role": "ADMIN"}); check("inscription ADMIN refusee -> 403", s == 403)
avant = taille_log()
user_email, user_tok, user = inscrire("alice")
check("inscription + connexion", user["role"] == "USER" and "motDePasse" not in json.dumps(user))
s, d = call("POST", "/auth/inscription", {"nom": "Alice", "email": user_email, "motDePasse": PWD}); check("email deja utilise -> 409", s == 409)
s, d = login(user_email, "mauvaisMdp1"); check("mauvais mot de passe -> 401", s == 401)
s, d = login("inconnu@test.tn"); check("email inconnu -> meme 401 (pas d'enumeration)", s == 401 and d["erreur"] == "Email ou mot de passe incorrect.")
s, d = call("GET", "/auth/moi", token=user_tok); check("GET /auth/moi", s == 200 and d["email"] == user_email)
s, d = call("GET", "/auth/moi"); check("sans token -> 401", s == 401)
s, d = call("GET", "/auth/moi", token="0" * 64); check("token invalide -> 401", s == 401)
s, d = call("POST", "/evenements", {"titre": "x"}, token=user_tok); check("USER ne peut pas creer d'evenement -> 403", s == 403)
s, d = call("GET", "/admin/utilisateurs", token=user_tok); check("USER ne peut pas acceder a /admin -> 403", s == 403)
s, d = call("GET", "/organisateur/statistiques", token=user_tok); check("USER ne peut pas voir les stats organisateur -> 403", s == 403)

tok = lien_dans_log("/verifier-email", avant)
if tok:
    s, d = call("POST", "/auth/verifier-email", {"token": tok}); check("verification e-mail", s == 200)
    s, d = call("POST", "/auth/verifier-email", {"token": tok}); check("jeton de verification a usage unique", s == 400)
    s, d = call("GET", "/auth/moi", token=user_tok); check("emailVerifie = true", d["emailVerifie"] is True)
else:
    print("  [skip] verification e-mail (journal serveur non fourni)")

if LOG:
    av = taille_log()
    s, d = call("POST", "/auth/mot-de-passe-oublie", {"email": user_email}); check("mot de passe oublie -> 200", s == 200)
    s2, d2 = call("POST", "/auth/mot-de-passe-oublie", {"email": f"inconnu.{SUF}@test.tn"}); check("meme reponse si compte inexistant", s2 == 200 and d == d2)
    tok = lien_dans_log("/reinitialiser-mot-de-passe", av)
    check("e-mail de reinitialisation emis", tok is not None)
    if tok:
        s, d = call("POST", "/auth/reinitialiser-mot-de-passe", {"token": tok, "motDePasse": "faible"}); check("nouveau mot de passe faible -> 400", s == 400)
        s, d = call("POST", "/auth/reinitialiser-mot-de-passe", {"token": tok, "motDePasse": "NouveauMdp9"}); check("reinitialisation", s == 200)
        s, d = call("POST", "/auth/reinitialiser-mot-de-passe", {"token": tok, "motDePasse": "NouveauMdp9"}); check("jeton de reinitialisation a usage unique", s == 400)
        s, d = call("GET", "/auth/moi", token=user_tok); check("anciennes sessions revoquees", s == 401)
        s, d = login(user_email, PWD); check("ancien mot de passe refuse", s == 401)
        s, d = login(user_email, "NouveauMdp9"); check("connexion avec le nouveau mot de passe", s == 200)
        user_tok = d["token"]

# --------------------------------------------------------------------------------------------
section("3. Organisateur : evenements (CRUD, propriete)")
org_email, org_tok, _ = inscrire("orga")
s, d = call("POST", "/auth/devenir-organisateur", token=org_tok); check("USER -> ORGANIZER", s == 200 and d["role"] == "ORGANIZER", d)
s, lieux = call("GET", "/lieux"); s, cats = call("GET", "/categories")
base = {"titre": "Test Concert " + SUF, "description": "desc", "dateDebut": dans(10), "dateFin": dans(10, 23), "prix": 20,
        "categorieId": cats[0]["id"], "lieuId": lieux[0]["id"], "capacite": 5, "postesBenevoles": 2}
s, d = call("POST", "/evenements", {**base, "titre": ""}, token=org_tok); check("titre vide -> 400", s == 400)
s, d = call("POST", "/evenements", {**base, "dateDebut": dans(-5)}, token=org_tok); check("date passee -> 400", s == 400)
s, d = call("POST", "/evenements", {**base, "dateFin": dans(9)}, token=org_tok); check("fin avant debut -> 400", s == 400)
s, d = call("POST", "/evenements", {**base, "categorieId": 99999}, token=org_tok); check("categorie inexistante -> 400", s == 400)
s, ev = call("POST", "/evenements", base, token=org_tok)
check("creation d'evenement", s == 201 and ev["organisateurId"] and ev["capacite"] == 5 and ev["publie"], ev)
EV = ev["id"]
s, d = call("PUT", f"/evenements/{EV}", {**base, "titre": "Modifie " + SUF, "prix": 25}, token=org_tok); check("modification par le proprietaire", s == 200 and d["prix"] == 25)
org2_email, org2_tok, _ = inscrire("orgb"); call("POST", "/auth/devenir-organisateur", token=org2_tok)
s, d = call("PUT", f"/evenements/{EV}", base, token=org2_tok); check("autre organisateur : modification -> 403", s == 403)
s, d = call("DELETE", f"/evenements/{EV}", token=org2_tok); check("autre organisateur : suppression -> 403", s == 403)
s, d = call("PATCH", f"/evenements/{EV}/publication", {"publie": False}, token=org_tok); check("depublication", s == 200 and d["publie"] is False)
s, d = call("GET", f"/evenements/{EV}"); check("evenement depublie invisible du public -> 404", s == 404)
s, d = call("GET", f"/evenements/{EV}", token=org_tok); check("... mais visible par son organisateur", s == 200)
s, d = call("GET", "/evenements?q=" + "Modifie+" + SUF); check("... et absent du catalogue", d["total"] == 0)
s, d = call("GET", "/organisateur/evenements", token=org_tok); check("liste de MES evenements", s == 200 and any(e["id"] == EV for e in d["elements"]))
s, d = call("GET", "/organisateur/evenements", token=org2_tok); check("isolation : l'autre organisateur ne le voit pas", not any(e["id"] == EV for e in d["elements"]))
s, d = call("POST", f"/reservations", {"evenementId": EV, "quantite": 1}, token=user_tok); check("reservation d'un evenement depublie -> 404", s == 404)
call("PATCH", f"/evenements/{EV}/publication", {"publie": True}, token=org_tok)

# --------------------------------------------------------------------------------------------
section("4. Reservations, billets QR, capacite")
s, d = call("POST", "/reservations", {"evenementId": EV, "quantite": 1})  ; check("reservation sans connexion -> 401", s == 401)
s, d = call("POST", "/reservations", {"evenementId": EV, "quantite": 0}, token=user_tok); check("quantite 0 -> 400", s == 400)
s, r1 = call("POST", "/reservations", {"evenementId": EV, "quantite": 2}, token=user_tok)
check("reservation de 2 places", s == 201 and r1["quantite"] == 2 and r1["montantTotal"] == 50 and r1["billet"]["code"].startswith("TN-"), r1)
code = r1["billet"]["code"]; qr = r1["billet"]["qr"]
check("QR signe (CODE.signature)", qr.startswith(code + ".") and len(qr) == len(code) + 17, qr)
s, d = call("GET", f"/evenements/{EV}"); check("places restantes decrementees", d["placesReservees"] == 2 and d["placesRestantes"] == 3, d)
s, d = call("POST", "/reservations", {"evenementId": EV, "quantite": 4}, token=user_tok); check("depassement de capacite -> 409", s == 409, d)
s, d = call("GET", "/reservations/moi", token=user_tok); check("mes reservations", s == 200 and len(d) == 1 and d[0]["billet"]["code"] == code)
s, d = call("GET", f"/reservations/{r1['id']}", token=org2_tok); check("reservation d'autrui illisible -> 404", s == 404)
s, d = call("DELETE", f"/reservations/{r1['id']}", token=org2_tok); check("annulation par un tiers -> 404", s == 404)

# concurrence : 8 clients veulent 1 place chacun, il en reste 3
users = [inscrire(f"conc{i}") for i in range(8)]
res = []
def go(tk):
    res.append(call("POST", "/reservations", {"evenementId": EV, "quantite": 1}, token=tk)[0])
th = [threading.Thread(target=go, args=(u[1],)) for u in users]
[t.start() for t in th]; [t.join() for t in th]
check("anti-survente : exactement 3 reservations acceptees sur 8 simultanees", res.count(201) == 3 and res.count(409) == 5, res)
s, d = call("GET", f"/evenements/{EV}"); check("capacite jamais depassee", d["placesReservees"] == 5 and d["placesRestantes"] == 0, d)
s, d = call("POST", "/reservations", {"evenementId": EV, "quantite": 1}, token=user_tok); check("evenement complet -> 409", s == 409 and "complet" in d["erreur"])

# --------------------------------------------------------------------------------------------
section("5. Controle d'acces : scan QR")
s, d = call("POST", "/billets/scan", {"code": code}, token=user_tok); check("USER ne peut pas scanner -> 403", s == 403)
s, d = call("POST", "/billets/scan", {"code": code}, token=org2_tok); check("autre organisateur : billet 'inconnu'", s == 200 and d["ok"] is False and d["resultat"] == "INCONNU", d)
s, d = call("POST", "/billets/scan", {"code": code + ".0000000000000000"}, token=org_tok); check("QR falsifie -> INVALIDE", d["ok"] is False and d["resultat"] == "INVALIDE", d)
s, d = call("POST", "/billets/scan", {"code": "TN-000000000000"}, token=org_tok); check("code inexistant -> INCONNU", d["ok"] is False and d["resultat"] == "INCONNU")
s, d = call("POST", "/billets/scan", {"code": "n'importe quoi"}, token=org_tok); check("code mal forme -> refuse", d["ok"] is False)
s, d = call("POST", "/billets/scan", {"code": qr}, token=org_tok); check("scan du QR signe -> OK", s == 200 and d["ok"] is True and d["quantite"] == 2, d)
s, d = call("POST", "/billets/scan", {"code": qr}, token=org_tok); check("2e scan -> DOUBLON", d["ok"] is False and d["resultat"] == "DOUBLON", d)
s, d = call("POST", "/billets/scan", {"code": code.lower()}, token=org_tok); check("saisie manuelle du meme billet -> DOUBLON", d["ok"] is False and d["resultat"] == "DOUBLON")
s, d = call("DELETE", f"/reservations/{r1['id']}", token=user_tok); check("annulation d'un billet deja scanne -> 409", s == 409)
sc = []
call_scan = lambda: sc.append(call("POST", "/billets/scan", {"code": users[0][0] and ""}, token=org_tok))
s, mine = call("GET", "/reservations/moi", token=users[0][1]); c0 = mine[0]["billet"]["code"] if mine else None
if c0:
    out = []
    def scan_conc():
        out.append(call("POST", "/billets/scan", {"code": c0}, token=org_tok)[1]["ok"])
    th = [threading.Thread(target=scan_conc) for _ in range(6)]
    [t.start() for t in th]; [t.join() for t in th]
    check("scans simultanees du meme billet : un seul accepte", out.count(True) == 1 and out.count(False) == 5, out)
s, d = call("GET", "/organisateur/scans", token=org_tok); check("journal des scans", s == 200 and len(d) >= 5 and {"OK", "DOUBLON"} <= {x["resultat"] for x in d}, d[:2])
s, d = call("GET", "/organisateur/scans", token=org2_tok); check("isolation du journal entre organisateurs", all(x["resultat"] == "INCONNU" for x in d))
s, d = call("GET", f"/evenements/{EV}/reservations", token=org_tok); check("reservations de l'evenement (organisateur)", s == 200 and len(d) == 4 and d[0]["utilisateurEmail"])
s, d = call("GET", f"/evenements/{EV}/reservations", token=org2_tok); check("reservations d'un evenement tiers -> 403", s == 403)
# annulation d'une reservation non scannee
s, mine = call("GET", "/reservations/moi", token=users[1][1])
if mine:
    s, d = call("DELETE", f"/reservations/{mine[0]['id']}", token=users[1][1]); check("annulation d'une reservation eligible", s == 204)
    s, d = call("GET", f"/evenements/{EV}"); check("place liberee apres annulation", d["placesRestantes"] == 1, d)
    s, d = call("POST", "/billets/scan", {"code": mine[0]["billet"]["code"]}, token=org_tok); check("billet annule refuse au scan", d["ok"] is False and d["resultat"] == "ANNULE", d)
    s, d = call("DELETE", f"/reservations/{mine[0]['id']}", token=users[1][1]); check("double annulation -> 409", s == 409)
s, d = call("DELETE", f"/evenements/{EV}", token=org_tok); check("suppression d'un evenement avec reservations -> 409", s == 409)
s, d = call("PUT", f"/evenements/{EV}", {**base, "capacite": 2}, token=org_tok); check("capacite < places reservees -> 409", s == 409)

# --------------------------------------------------------------------------------------------
section("6. Volontariat")
s, m = call("POST", "/missions", {"evenementId": EV, "titre": "Accueil", "quota": 1, "lieu": "Hall", "avantage": "Badge"}, token=org_tok)
check("creation de mission", s == 201 and m["quota"] == 1 and m["restantes"] == 1, m)
MID = m["id"]
s, d = call("POST", "/missions", {"evenementId": EV, "titre": "x", "quota": 1}, token=org2_tok); check("mission sur l'evenement d'autrui -> 403", s == 403)
s, d = call("POST", "/missions", {"evenementId": EV, "titre": "x", "quota": 0}, token=org_tok); check("quota 0 -> 400", s == 400)
s, d = call("GET", f"/missions?evenementId={EV}"); check("liste publique des missions", s == 200 and any(x["id"] == MID for x in d))
cand = {"etablissement": "INSAT", "competences": ["Python", "Anglais"], "disponibilite": "Weekend"}
s, c1 = call("POST", f"/missions/{MID}/candidatures", cand, token=user_tok); check("candidature", s == 201 and c1["statut"] == "EN_ATTENTE" and c1["competences"] == ["Python", "Anglais"], c1)
s, d = call("POST", f"/missions/{MID}/candidatures", cand, token=user_tok); check("candidature en double -> 409", s == 409)
s, d = call("POST", f"/missions/{MID}/candidatures", cand); check("candidature sans connexion -> 401", s == 401)
s, d = call("POST", f"/missions/{MID}/candidatures", {"etablissement": ""}, token=users[2][1]); check("candidature incomplete -> 400", s == 400)
s, c2 = call("POST", f"/missions/{MID}/candidatures", cand, token=users[2][1]); check("2e candidat", s == 201)
s, d = call("GET", "/candidatures/moi", token=user_tok); check("mes candidatures", s == 200 and len(d) == 1 and d[0]["id"] == c1["id"])
s, d = call("GET", f"/missions/{MID}", token=user_tok); check("la mission expose ma candidature", d["maCandidatureStatut"] == "EN_ATTENTE")
s, d = call("GET", "/organisateur/candidatures", token=org_tok); check("candidatures recues (organisateur)", s == 200 and {c1["id"], c2["id"]} <= {x["id"] for x in d})
s, d = call("GET", "/organisateur/candidatures", token=org2_tok); check("isolation des candidatures", not any(x["id"] in (c1["id"], c2["id"]) for x in d))
s, d = call("PATCH", f"/candidatures/{c1['id']}", {"statut": "ACCEPTEE"}, token=org2_tok); check("traitement par un tiers -> 403", s == 403)
s, d = call("PATCH", f"/candidatures/{c1['id']}", {"statut": "ACCEPTEE"}, token=user_tok); check("traitement par un simple USER -> 403", s == 403)
s, d = call("PATCH", f"/candidatures/{c1['id']}", {"statut": "ACCEPTEE"}, token=org_tok); check("acceptation", s == 200 and d["statut"] == "ACCEPTEE")
s, d = call("PATCH", f"/candidatures/{c2['id']}", {"statut": "ACCEPTEE"}, token=org_tok); check("acceptation au-dela du quota -> 409", s == 409, d)
s, d = call("GET", f"/missions/{MID}"); check("compteur inscrits / restantes", d["inscrits"] == 1 and d["restantes"] == 0, d)
s, d = call("POST", f"/missions/{MID}/candidatures", cand, token=users[3][1]); check("mission complete : plus de candidature -> 409", s == 409)
s, d = call("PATCH", f"/candidatures/{c2['id']}", {"statut": "REFUSEE"}, token=org_tok); check("refus", s == 200 and d["statut"] == "REFUSEE")
s, d = call("PATCH", f"/candidatures/{c2['id']}", {"statut": "n'importe"}, token=org_tok); check("statut invalide -> 400", s == 400)

# --------------------------------------------------------------------------------------------
section("7. Statistiques organisateur")
s, st = call("GET", "/organisateur/statistiques", token=org_tok)
check("statistiques calculees en base", s == 200 and st["evenementsTotal"] == 1 and st["billetsVendus"] == 4 and st["scans"] >= 2, st)
check("revenu = sum des reservations confirmees", st["revenu"] == 4 * 25, st["revenu"])
check("benevoles : acceptes / refuses", st["benevoles"]["acceptes"] == 1 and st["benevoles"]["refuses"] == 1, st["benevoles"])
check("performance par evenement", st["performance"][0]["id"] == EV and st["performance"][0]["tauxRemplissage"] == 80.0, st["performance"])
s, st2 = call("GET", "/organisateur/statistiques", token=org2_tok); check("isolation des statistiques", st2["evenementsTotal"] == 0 and st2["billetsVendus"] == 0 and st2["revenu"] == 0)
s, d = call("PATCH", f"/reservations/{r1['id']}/paiement", {"statut": "PAYE"}, token=org_tok); check("encaissement sur place", s == 200 and d["statutPaiement"] == "PAYE")
s, st = call("GET", "/organisateur/statistiques", token=org_tok); check("revenu encaisse", st["revenuEncaisse"] == 50, st["revenuEncaisse"])

# --------------------------------------------------------------------------------------------
section("8. Administration")
s, a = login(*ADMIN); check("connexion administrateur", s == 200 and a["utilisateur"]["role"] == "ADMIN", a)
adm = a["token"]
s, d = call("GET", f"/admin/utilisateurs?q={SUF}&taille=5", token=adm); check("liste / recherche des utilisateurs", s == 200 and d["total"] >= 10 and len(d["elements"]) == 5)
s, d = call("GET", "/admin/utilisateurs?role=ORGANIZER", token=adm); check("filtre par role", all(u["role"] == "ORGANIZER" for u in d["elements"]))
s, d = call("PATCH", f"/admin/utilisateurs/{a['utilisateur']['id']}", {"role": "USER"}, token=adm); check("un admin ne peut pas se retrograder -> 409", s == 409)
s, d = call("PATCH", f"/admin/utilisateurs/{user['id']}", {"statut": "SUSPENDU"}, token=adm); check("suspension d'un compte", s == 200 and d["statut"] == "SUSPENDU")
s, d = call("GET", "/auth/moi", token=user_tok); check("session du compte suspendu revoquee", s == 401)
s, d = login(user_email, "NouveauMdp9" if LOG else PWD); check("connexion d'un compte suspendu -> 403", s == 403, d)
s, d = call("PATCH", f"/admin/utilisateurs/{user['id']}", {"statut": "ACTIF"}, token=adm); check("reactivation", s == 200 and d["statut"] == "ACTIF")
s, d = login(user_email, "NouveauMdp9" if LOG else PWD); check("connexion apres reactivation", s == 200)
s, d = call("PATCH", f"/admin/utilisateurs/{user['id']}", {"role": "ORGANIZER", "organisateurVerifie": True}, token=adm); check("promotion + verification organisateur", s == 200 and d["role"] == "ORGANIZER" and d["organisateurVerifie"])
s, d = call("PATCH", f"/admin/evenements/{EV}/moderation", {"decision": "REJETE"}, token=adm); check("moderation : rejet", s == 200 and d["moderation"] == "REJETE")
s, d = call("GET", f"/evenements/{EV}"); check("evenement rejete invisible du public", s == 404)
s, d = call("GET", "/admin/evenements?moderation=REJETE", token=adm); check("liste admin filtree par moderation", any(e["id"] == EV for e in d["elements"]))
s, d = call("PATCH", f"/admin/evenements/{EV}/moderation", {"decision": "APPROUVE"}, token=adm); check("moderation : approbation", s == 200)
s, d = call("PATCH", f"/admin/evenements/{EV}/moderation", {"decision": "x"}, token=org_tok); check("moderation par un organisateur -> 403", s == 403)
s, d = call("PUT", f"/evenements/{EV}", {**base, "capacite": 10}, token=adm); check("admin peut modifier n'importe quel evenement", s == 200 and d["capacite"] == 10)
s, cat = call("POST", "/categories", {"nom": "Cat " + SUF}, token=adm); check("creation de categorie", s == 201)
s, d = call("POST", "/categories", {"nom": "Cat " + SUF}, token=adm); check("categorie en double -> 409", s == 409)
s, d = call("PUT", f"/categories/{cat['id']}", {"nom": "Cat2 " + SUF}, token=adm); check("modification de categorie", s == 200 and d["nom"].startswith("Cat2"))
s, d = call("POST", "/categories", {"nom": "x"}, token=org_tok); check("categorie par un organisateur -> 403", s == 403)
s, d = call("DELETE", f"/categories/{base['categorieId']}", token=adm); check("categorie utilisee non supprimable -> 409", s == 409, d)
s, d = call("DELETE", f"/categories/{cat['id']}", token=adm); check("suppression d'une categorie libre", s == 204)
s, lieu = call("POST", "/lieux", {"nom": "Salle " + SUF, "ville": "Gabes", "latitude": 33.88, "longitude": 10.1}, token=adm)
check("creation de lieu GPS (region derivee)", s == 201 and lieu["region"] == "sud", lieu)
s, d = call("POST", "/lieux", {"nom": "Salle", "ville": "X", "latitude": 99, "longitude": 10}, token=adm); check("GPS invalide -> 400", s == 400)
s, d = call("DELETE", f"/lieux/{lieu['id']}", token=adm); check("suppression d'un lieu libre", s == 204)
s, d = call("POST", "/sources", {"nom": "Src " + SUF, "url": "https://exemple.tn"}, token=adm); check("creation de source", s == 201)
s, d = call("DELETE", f"/sources/{d['id']}", token=adm); check("suppression de source", s == 204)
s, d = call("GET", "/admin/statistiques", token=adm); check("statistiques de la plateforme", s == 200 and d["utilisateurs"]["total"] >= 10 and d["reservations"]["confirmees"] >= 3, d)
s, d = call("GET", "/admin/reservations?taille=3", token=adm); check("suivi des reservations", s == 200 and len(d["elements"]) == 3 and d["total"] >= 4)
s, d = call("GET", "/admin/reservations", token=org_tok); check("suivi des reservations interdit aux organisateurs -> 403", s == 403)

# --------------------------------------------------------------------------------------------
section("9. Deconnexion, limitation de debit")
e2, t2, _ = inscrire("bye")
s, d = call("POST", "/auth/deconnexion", token=t2); check("deconnexion", s == 204)
s, d = call("GET", "/auth/moi", token=t2); check("token revoque apres deconnexion", s == 401)
codes = [login(f"flood.{SUF}@test.tn", "xxxxxxx1")[0] for _ in range(14)]
check("limitation de debit sur la connexion (429)", 429 in codes, codes)
s, d = call("POST", "/auth/inscription", data := None) if False else (0, 0)
req = urllib.request.Request(BASE + "/auth/connexion", method="POST", data=b"{pas du json")
req.add_header("Content-Type", "application/json")
try:
    urllib.request.urlopen(req)
except urllib.error.HTTPError as e:
    check("JSON invalide -> 400 (ou 429 si limite atteinte)", e.code in (400, 429), e.code)
req = urllib.request.Request(BASE + "/evenements", method="OPTIONS")
req.add_header("Origin", "http://localhost:5173")
with urllib.request.urlopen(req) as r:
    check("CORS preflight autorise l'origine du front", r.status == 204 and r.headers.get("Access-Control-Allow-Origin") == "http://localhost:5173")
req = urllib.request.Request(BASE + "/evenements", method="GET")
req.add_header("Origin", "http://evil.example")
with urllib.request.urlopen(req) as r:
    check("CORS : origine inconnue non autorisee", r.headers.get("Access-Control-Allow-Origin") is None)

print(f"\n==== {OK} reussis, {KO} echecs")
sys.exit(1 if KO else 0)
