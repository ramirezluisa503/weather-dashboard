import { useEffect, useState } from 'react';
import { getAvailableCities } from '../api/weatherApi';

// Ciudades con mediciones guardadas (por las que se puede preguntar al asistente).
// refreshKey cambia cuando llega un dato nuevo por WebSocket → la lista se vuelve a pedir y crece sola.
export default function useAvailableCities(refreshKey = 0) {
  const [result, setResult] = useState({ cities: [], error: null, requestKey: null });

  const requestKey = String(refreshKey);

  useEffect(() => {
    let cancelled = false;

    getAvailableCities()
      .then((cities) => {
        if (!cancelled) setResult({ cities, error: null, requestKey });
      })
      .catch((err) => {
        // Si falla una actualización, se conserva la última lista conocida
        if (!cancelled) setResult((previous) => ({ ...previous, error: err.message, requestKey }));
      });

    return () => {
      cancelled = true;
    };
  }, [requestKey]);

  return {
    cities: result.cities,
    error: result.error,
    // Solo la primera carga muestra "cargando"; las actualizaciones no hacen parpadear la lista
    loading: result.requestKey === null,
  };
}
