// `reservation` = objet retourne par useReservation()
export default function ReservationModal({ reservation }) {
  const { isOpen, event, ticketCount, unitPriceLabel, totalLabel, closeModal: onClose, updateTicketCount, confirmBooking: onConfirm, envoi, maxPlaces } = reservation;
  return (
    <div className={`fixed inset-0 z-[55] ${isOpen ? 'flex' : 'hidden'} items-center justify-center bg-black/80 backdrop-blur-xl p-space-md`} id="reservation-modal" onClick={onClose}>
    <div role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()} className="relative w-full max-w-lg bg-surface-container-low rounded-xl p-space-lg shadow-[0_20px_50px_rgba(0,0,0,0.8)] animate-in fade-in zoom-in duration-200">
    <button aria-label="Fermer la modal" className="absolute top-space-md right-space-md w-8 h-8 rounded-full bg-surface-container text-on-surface-variant hover:text-on-surface hover:bg-surface-container-highest flex items-center justify-center cursor-pointer transition-colors" onClick={onClose}>
    <span className="material-symbols-outlined text-lg">close</span>
    </button>
    <div className="space-y-space-md">
    <div>
    <span className="inline-flex items-center gap-1 font-label-sm text-label-sm text-primary uppercase font-bold tracking-wider mb-1">
    <span className="w-2 h-2 rounded-full bg-primary animate-ping"></span>
                Réservation Immédiate • EVENTN Pass
              </span>
    <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold leading-snug" id="modal-event-title">
    {event.title}
    </h3>
    <p className="font-body-sm text-body-sm text-outline flex items-center gap-1 mt-0.5" id="modal-event-venue">
    <span className="material-symbols-outlined text-xs">location_on</span> {event.venue} • {event.date}
    </p>
    </div>
    <div className="bg-surface-container p-space-md rounded-lg flex items-center justify-between">
    <div>
    <span className="block font-label-md text-label-md text-on-surface font-semibold">Pass Standard Adulte</span>
    <span className="block font-body-sm text-body-sm text-outline" id="modal-unit-price">{unitPriceLabel}</span>
    {event.restantes != null && <span className={`block font-label-sm text-label-sm ${event.restantes <= 20 ? 'text-primary font-bold' : 'text-outline'}`}>{event.restantes} place{event.restantes > 1 ? 's' : ''} restante{event.restantes > 1 ? 's' : ''} • max {maxPlaces} par commande</span>}
    </div>
    <div className="flex items-center gap-space-sm bg-surface-container-lowest px-space-xs py-1 rounded-md">
    <button className="w-8 h-8 rounded flex items-center justify-center bg-surface-container-high hover:bg-surface-bright text-on-surface font-bold" onClick={() => updateTicketCount(-1)} disabled={ticketCount <= 1} aria-label="Retirer une place">-</button>
    <span className="font-headline-sm text-title-md text-on-surface w-6 text-center" id="ticket-count">{ticketCount}</span>
    <button className="w-8 h-8 rounded flex items-center justify-center bg-surface-container-high hover:bg-surface-bright text-on-surface font-bold" onClick={() => updateTicketCount(1)} disabled={ticketCount >= maxPlaces} aria-label="Ajouter une place">+</button>
    </div>
    </div>
    <div className="bg-surface-container-lowest p-space-md rounded-lg flex items-center gap-space-md">
    <div className="w-20 h-20 bg-white p-1 rounded-md flex-shrink-0 flex items-center justify-center shadow-md">
    <svg className="w-full h-full text-black" fill="currentColor" viewBox="0 0 100 100">
    <rect height="30" rx="4" width="30" x="5" y="5"></rect>
    <rect fill="white" height="20" width="20" x="10" y="10"></rect>
    <rect height="10" width="10" x="15" y="15"></rect>
    <rect height="30" rx="4" width="30" x="65" y="5"></rect>
    <rect fill="white" height="20" width="20" x="70" y="10"></rect>
    <rect height="10" width="10" x="75" y="15"></rect>
    <rect height="30" rx="4" width="30" x="5" y="65"></rect>
    <rect fill="white" height="20" width="20" x="10" y="70"></rect>
    <rect height="10" width="10" x="15" y="75"></rect>
    <rect height="8" width="8" x="42" y="10"></rect>
    <rect height="8" width="8" x="52" y="18"></rect>
    <rect fill="#EC4899" height="16" rx="2" width="16" x="42" y="42"></rect>
    <rect height="8" width="8" x="65" y="45"></rect>
    <rect height="8" width="8" x="75" y="55"></rect>
    <rect height="8" width="8" x="15" y="45"></rect>
    <rect height="12" width="12" x="45" y="68"></rect>
    <rect height="8" width="14" x="65" y="75"></rect>
    <rect height="10" width="10" x="85" y="85"></rect>
    </svg>
    </div>
    <div className="space-y-0.5">
    <span className="font-label-sm text-label-sm text-tertiary uppercase font-bold tracking-wide">Validation Instantanée</span>
    <div className="font-title-md text-body-md text-on-surface font-semibold">Génération QR Sécurisée</div>
    <p className="font-body-sm text-body-sm text-outline leading-tight">
                  Votre billet QR apparaît aussitôt dans « Billetterie & QR ». Présentez-le à l'entrée : il n'est valable qu'une fois.
                </p>
    </div>
    </div>
    <div className="pt-space-xs space-y-space-sm">
    <div className="flex items-center justify-between">
    <span className="font-label-lg text-label-lg text-on-surface">Montant Total à régler :</span>
    <div className="flex items-baseline gap-1">
    <span className="font-headline-sm text-headline-sm text-primary font-bold" id="modal-total-price">{totalLabel}</span>
    <span className="font-label-sm text-label-sm text-on-surface">TND</span>
    </div>
    </div>
    <button className="w-full py-space-sm rounded-lg bg-gradient-to-r from-tertiary-container to-tertiary text-on-tertiary-container font-label-lg text-label-lg font-bold shadow-[0_0_20px_rgba(76,215,246,0.5)] hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-space-xs" id="confirm-pay-btn" onClick={onConfirm} disabled={envoi}><span className={`material-symbols-outlined text-lg ${envoi ? 'animate-spin' : ''}`}>{envoi ? 'progress_activity' : 'check_circle'}</span>{envoi ? 'Réservation en cours…' : 'Confirmer et Obtenir mon QR Pass'}</button>
    <p className="text-center font-label-sm text-label-sm text-outline">
                Plateforme certifiée • Protection Acheteur EVENTN Tunisie
              </p>
    </div>
    </div>
    </div>
    </div>
  );
}
