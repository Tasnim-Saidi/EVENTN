import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { billets } from '../services/billets.js';

// Etat par defaut de la modale (identique au site d'origine, jamais affiche tant qu'elle est fermee)
const DEFAULT_EVENT = { title: '', venue: '', price: 0, date: '' };

/**
 * Modale de reservation (design d'origine) + creation de la reservation et du billet QR (POST /reservations) :
 *  - non connecte  -> redirection vers /connexion puis retour sur la page
 *  - connecte      -> reservation enregistree en base (capacite verifiee par le serveur), puis « Billetterie & QR »
 */
export default function useReservation() {
  const { utilisateur } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [event, setEvent] = useState(DEFAULT_EVENT);
  const [ticketCount, setTicketCount] = useState(1);
  const [isOpen, setIsOpen] = useState(false);
  const [envoi, setEnvoi] = useState(false);

  const openModal = useCallback((nextEvent) => {
    setEvent(nextEvent);
    setTicketCount(1);
    setIsOpen(true);
  }, []);
  const closeModal = useCallback(() => setIsOpen(false), []);
  // 10 places max par personne (regle serveur), et jamais plus que les places restantes
  const maxPlaces = Math.max(1, Math.min(10, event.restantes ?? 10));
  const updateTicketCount = useCallback((delta) => {
    setTicketCount((count) => Math.max(1, Math.min(maxPlaces, count + delta)));
  }, [maxPlaces]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setIsOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const confirmBooking = useCallback(async () => {
    if (envoi) return;
    if (!utilisateur) {
      setIsOpen(false);
      toast('Connectez-vous pour réserver votre pass', 'erreur');
      navigate('/connexion', { state: { from: pathname } });
      return;
    }
    setEnvoi(true);
    try {
      await billets.reserver(event.id, ticketCount);
      setIsOpen(false);
      toast("Billet QR généré avec succès ! Retrouvez-le dans « Billetterie & QR ».");
      navigate('/billetterie-qr');
    } catch (err) {
      // capacite atteinte, evenement termine, session expiree... : le message du serveur est affiche tel quel
      toast(err.message, 'erreur');
    } finally {
      setEnvoi(false);
    }
  }, [utilisateur, event, ticketCount, toast, navigate, pathname, envoi]);

  const total = event.price * ticketCount;
  return {
    event,
    ticketCount,
    isOpen,
    envoi,
    maxPlaces,
    unitPriceLabel: event.price === 0 ? 'Gratuit (Accès libre / Sélection)' : `${event.price} TND / place`,
    totalLabel: total.toFixed(3),
    openModal,
    closeModal,
    updateTicketCount,
    confirmBooking,
  };
}
