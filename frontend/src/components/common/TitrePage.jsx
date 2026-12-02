import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Titre de l'onglet du navigateur selon la page (les pages d'evenement le precisent elles-memes via useTitre)
const TITRES = [
  [/^\/decouvrir/, 'Découvrir les événements'],
  [/^\/carte-interactive/, 'Carte interactive'],
  [/^\/billetterie-qr/, 'Mes billets'],
  [/^\/volontariat/, 'Missions bénévoles'],
  [/^\/profil-utilisateur/, 'Mon profil'],
  [/^\/creer-un-evenement/, 'Créer un événement'],
  [/^\/evenements\/\d+\/modifier/, "Modifier l'événement"],
  [/^\/evenements\/\d+/, 'Événement'],
  [/^\/espace-organisateur\/controle-acces/, "Contrôle d'accès"],
  [/^\/espace-organisateur\/benevoles/, 'Gestion des bénévoles'],
  [/^\/espace-organisateur/, 'Espace organisateur'],
  [/^\/admin/, 'Administration'],
  [/^\/connexion/, 'Connexion'],
  [/^\/mot-de-passe-oublie/, 'Mot de passe oublié'],
  [/^\/reinitialiser-mot-de-passe/, 'Nouveau mot de passe'],
  [/^\/verifier-email/, 'Confirmation e-mail'],
];

export const titreDocument = (titre) => { document.title = titre ? `${titre} · EVENTN Tunisie` : 'EVENTN Tunisie'; };

export default function TitrePage() {
  const { pathname } = useLocation();
  useEffect(() => {
    titreDocument(TITRES.find(([re]) => re.test(pathname))?.[1] ?? 'Page introuvable');
  }, [pathname]);
  return null;
}
