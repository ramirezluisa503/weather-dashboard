import { useMemo, useState } from 'react';
import { Input, Spin } from 'antd';
import { DownOutlined, EnvironmentOutlined, UpOutlined } from '@ant-design/icons';
import { SUGGESTED_CITIES, normalizeCityName } from '../constants/cities';
import useAvailableCities from '../hooks/useAvailableCities';

// Columna del asistente: por qué ciudades se puede preguntar (con datos) y cuáles aún no.
// Se actualiza sola (refreshKey) y un clic en una ciudad con datos escribe una pregunta de ejemplo.
export default function CityAvailability({ refreshKey, onAsk }) {
  const { cities, error, loading } = useAvailableCities(refreshKey);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false); // solo aplica en celular (lista plegable)

  const { withData, withoutData } = useMemo(() => {
    const saved = new Set(cities.map((item) => normalizeCityName(item.city)));
    const search = normalizeCityName(query);
    const matches = (name) => normalizeCityName(name).includes(search);
    return {
      withData: cities.filter((item) => matches(item.city)),
      withoutData: SUGGESTED_CITIES.filter((name) => !saved.has(normalizeCityName(name)) && matches(name)),
    };
  }, [cities, query]);

  return (
    <aside className={expanded ? 'city-list panel is-expanded' : 'city-list panel'} aria-label="Ciudades disponibles">
      {/* En celular este encabezado abre y cierra la lista; en computador siempre está abierta */}
      <button
        type="button"
        className="city-list__toggle"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
      >
        <EnvironmentOutlined /> Ciudades disponibles
        <span className="city-list__toggle-icon">{expanded ? <UpOutlined /> : <DownOutlined />}</span>
      </button>
      <h2 className="city-list__title">
        <EnvironmentOutlined /> Ciudades disponibles
      </h2>

      <div className="city-list__body">
        <Input.Search
          placeholder="Buscar ciudad"
          allowClear
          maxLength={100}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Buscar ciudad en la lista"
        />

        {loading ? (
          <Spin size="small" className="city-list__loading" />
        ) : (
          <>
            {error && cities.length === 0 && <p className="city-list__note">No se pudo cargar la lista de ciudades.</p>}

            <section>
              <h3 className="city-list__section">✅ Puede preguntar por ({withData.length})</h3>
              {withData.length === 0 ? (
                <p className="city-list__note">Ninguna ciudad coincide con la búsqueda.</p>
              ) : (
                <ul className="city-list__items">
                  {withData.map((item) => (
                    <li key={item.city}>
                      <button
                        type="button"
                        className="city-chip"
                        onClick={() => onAsk(`¿Cuál es la temperatura promedio de ${item.city}?`)}
                        title={`${item.measurements} mediciones guardadas · clic para escribir una pregunta`}
                      >
                        <span>{item.city}</span>
                        <span className="city-chip__count">{item.measurements}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {withoutData.length > 0 && (
              <section>
                <h3 className="city-list__section">⏳ Aún sin datos</h3>
                <p className="city-list__note">Compárelas en la pestaña Comparación para guardar sus datos.</p>
                <ul className="city-list__items">
                  {withoutData.map((name) => (
                    <li key={name} className="city-chip city-chip--disabled">
                      {name}
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </aside>
  );
}
