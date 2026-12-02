import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Vide } from './Etat.jsx';

// Page reservee aux administrateurs (le serveur re-verifie le role sur chaque requete /admin/*).
export default function RequireAdmin({ children }) {
  const { estAdmin } = useAuth();
  if (estAdmin) return children;
  return (
    <div className="bg-surface-container-low rounded-xl mx-gutter my-space-xl">
      <Vide icone="lock" titre="Accès réservé aux administrateurs" texte="Votre compte n'a pas les droits nécessaires pour consulter cette page.">
        <Link to="/decouvrir" className="px-space-md py-2 rounded-lg bg-tertiary-container text-on-tertiary font-label-md font-bold">Retour aux événements</Link>
      </Vide>
    </div>
  );
}
