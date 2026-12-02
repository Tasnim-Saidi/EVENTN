import { useEffect, useState } from 'react';
import { api, ApiError } from '../services/api.js';

// 'verification' | 'en-ligne' | 'hors-ligne' : ping GET /evenements toutes les 30 s
export function useApiStatus() {
  const [statut, setStatut] = useState('verification');
  useEffect(() => {
    let actif = true;
    const ping = async () => {
      try {
        await api.get('/evenements');
        actif && setStatut('en-ligne');
      } catch (e) {
        actif && setStatut(e instanceof ApiError && e.status !== 0 && e.status < 500 ? 'en-ligne' : 'hors-ligne');
      }
    };
    ping();
    const t = setInterval(ping, 30000);
    return () => { actif = false; clearInterval(t); };
  }, []);
  return statut;
}
