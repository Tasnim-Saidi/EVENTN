import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { Chargement } from './Etat.jsx';

export default function RequireAuth({ children }) {
  const { connecte, verification } = useAuth();
  const location = useLocation();
  if (verification) return <Chargement texte="Vérification de la session…" />;
  if (!connecte) return <Navigate to="/connexion" replace state={{ from: location.pathname + location.search }} />;
  return children;
}
