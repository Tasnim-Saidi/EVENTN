import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from './layouts/PublicLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import RequireAuth from './components/common/RequireAuth.jsx';
import RequireOrganisateur from './components/common/RequireOrganisateur.jsx';
import RequireAdmin from './components/common/RequireAdmin.jsx';
import Decouvrir from './pages/Decouvrir.jsx';
import CarteInteractive from './pages/CarteInteractive.jsx';
import Billetterie from './pages/Billetterie.jsx';
import CreerEvenement from './pages/CreerEvenement.jsx';
import EvenementDetail from './pages/EvenementDetail.jsx';
import ModifierEvenement from './pages/ModifierEvenement.jsx';
import Profil from './pages/Profil.jsx';
import Connexion from './pages/Connexion.jsx';
import Volontariat from './pages/Volontariat.jsx';
import { MotDePasseOublie, ReinitialiserMotDePasse, VerifierEmail } from './pages/CompteLiens.jsx';
import NotFound from './pages/NotFound.jsx';
import Admin from './pages/admin/Admin.jsx';
import Dashboard from './pages/organisateur/Dashboard.jsx';
import ControleAcces from './pages/organisateur/ControleAcces.jsx';
import GestionBenevoles from './pages/organisateur/GestionBenevoles.jsx';

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<Navigate to="/decouvrir" replace />} />
        <Route path="/decouvrir" element={<Decouvrir />} />
        <Route path="/evenements/:id" element={<EvenementDetail />} />
        <Route path="/evenements/:id/modifier" element={<RequireAuth><RequireOrganisateur><ModifierEvenement /></RequireOrganisateur></RequireAuth>} />
        <Route path="/carte-interactive" element={<CarteInteractive />} />
        <Route path="/billetterie-qr" element={<RequireAuth><Billetterie /></RequireAuth>} />
        <Route path="/volontariat" element={<Volontariat />} />
        <Route path="/creer-un-evenement" element={<RequireAuth><RequireOrganisateur><CreerEvenement /></RequireOrganisateur></RequireAuth>} />
        <Route path="/profil-utilisateur" element={<RequireAuth><Profil /></RequireAuth>} />
        <Route path="/admin" element={<RequireAuth><RequireAdmin><Admin /></RequireAdmin></RequireAuth>} />
        <Route path="/connexion" element={<Connexion />} />
        <Route path="/mot-de-passe-oublie" element={<MotDePasseOublie />} />
        <Route path="/reinitialiser-mot-de-passe" element={<ReinitialiserMotDePasse />} />
        <Route path="/verifier-email" element={<VerifierEmail />} />
        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="/espace-organisateur" element={<RequireAuth><AdminLayout /></RequireAuth>}>
        <Route index element={<Dashboard />} />
        <Route path="controle-acces" element={<ControleAcces />} />
        <Route path="benevoles" element={<GestionBenevoles />} />
      </Route>
    </Routes>
  );
}
