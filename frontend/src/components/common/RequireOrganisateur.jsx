import { useState } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

// Les fonctions d'organisation exigent le role ORGANIZER (ou ADMIN), verifie aussi cote serveur.
// Un participant peut demander ce role en un clic (POST /auth/devenir-organisateur).
export default function RequireOrganisateur({ children }) {
  const { estOrganisateur, devenirOrganisateur } = useAuth();
  const toast = useToast();
  const [envoi, setEnvoi] = useState(false);
  if (estOrganisateur) return children;

  async function devenir() {
    setEnvoi(true);
    try {
      await devenirOrganisateur();
      toast('Votre compte est maintenant un compte organisateur');
    } catch (err) {
      toast(err.message, 'erreur');
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <div className="w-full px-gutter py-space-xl max-w-xl mx-auto">
      <div className="bg-surface-container-low rounded-xl p-space-lg shadow-xl text-center space-y-space-md">
        <span className="material-symbols-outlined text-4xl text-tertiary">badge</span>
        <h1 className="font-headline-sm text-headline-sm font-bold text-on-surface">Espace réservé aux organisateurs</h1>
        <p className="font-body-md text-on-surface-variant">
          Créez et gérez vos événements, vos billets, vos équipes de bénévoles et le contrôle d'accès en passant à un compte organisateur.
        </p>
        <button disabled={envoi} onClick={devenir} className="px-space-lg py-2 rounded-lg bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary font-label-md font-bold hover:brightness-110 disabled:opacity-60">
          {envoi ? 'Patientez…' : 'Devenir organisateur'}
        </button>
      </div>
    </div>
  );
}
