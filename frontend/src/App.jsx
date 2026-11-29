import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, FloatButton, Spin, message } from 'antd';
import { RobotOutlined } from '@ant-design/icons';
import AssistantPanel from './components/AssistantPanel';
import CitySelector from './components/CitySelector';
import ComparisonChart from './components/ComparisonChart';
import HistoryTable from './components/HistoryTable';
import Navbar from './components/Navbar';
import WeatherCard from './components/WeatherCard';
import Welcome from './components/Welcome';
import useDashboard from './hooks/useDashboard';
import useWeatherSocket from './hooks/useWeatherSocket';

export default function App() {
  const [view, setView] = useState('comparison');
  // Sin ciudades al entrar: no se consulta nada hasta que el usuario presione Comparar
  const [cities, setCities] = useState({ city1: '', city2: '' });
  const { data, error, loading, reload } = useDashboard(cities.city1, cities.city2);
  // Guía de la página: completa al entrar; se oculta en cada comparación
  const [guideOpen, setGuideOpen] = useState(true);
  const [historyVersion, setHistoryVersion] = useState(0);
  // Mediciones nuevas que el usuario aún no ha visto: contador en la pestaña Histórico
  const [unseenCount, setUnseenCount] = useState(0);
  // top: 90 → debajo de la navbar fija; maxCount: 1 → nunca se apilan (un aviso nuevo reemplaza al anterior)
  const [messageApi, messageContext] = message.useMessage({ top: 90, maxCount: 1 });

  // Datos de las ciudades comparadas que llegan casi al mismo tiempo (Celery las refresca juntas):
  // se juntan unos instantes para mostrar UN solo aviso y recargar el dashboard UNA sola vez
  const pendingRef = useRef([]);
  const flushTimerRef = useRef(null);
  useEffect(() => () => clearTimeout(flushTimerRef.current), []);

  // Cambiar de pestaña; al abrir el Histórico, las mediciones nuevas ya se vieron
  const changeView = useCallback((nextView) => {
    setView(nextView);
    if (nextView === 'history') setUnseenCount(0);
  }, []);

  // Qué hacer cuando el backend avisa por WebSocket que se guardó un dato nuevo
  const handleSocketEvent = useCallback(
    (event) => {
      if (event.event !== 'weather_created') return;
      const { weather } = event;

      // La tabla siempre se actualiza (muestra todas las ciudades)
      setHistoryVersion((version) => version + 1);
      if (view !== 'history') setUnseenCount((count) => count + 1);

      // Aviso y recarga del dashboard SOLO para las ciudades que se están comparando
      const selected = [cities.city1, cities.city2].map((city) => city.toLowerCase());
      if (!selected.includes(weather.city.toLowerCase())) return;

      pendingRef.current.push(weather);
      clearTimeout(flushTimerRef.current);
      flushTimerRef.current = setTimeout(() => {
        const summary = pendingRef.current
          .map((item) => `${item.city} ${item.temperature.toFixed(1)} °C`)
          .join(' · ');
        pendingRef.current = [];
        reload();
        messageApi.info(`Datos actualizados: ${summary}`);
      }, 1500);
    },
    [cities, reload, messageApi, view],
  );

  const socketStatus = useWeatherSocket(handleSocketEvent);

  return (
    <>
      {messageContext}
      <main className="app">
        <Navbar
          view={view}
          onViewChange={changeView}
          socketStatus={socketStatus}
          historyBadge={unseenCount}
        />

        {/* Las vistas se OCULTAN (hidden) en vez de desmontarse: así conservan su estado
            (por ejemplo, el filtro y la página de la tabla) al cambiar de pestaña */}
        <div className="view" hidden={view !== 'comparison'}>
          {/* Guía de la página: se oculta al comparar y se puede volver a abrir */}
          <Welcome open={guideOpen} onOpenChange={setGuideOpen} onNavigate={changeView} />

          <CitySelector
            initialCity1={cities.city1}
            initialCity2={cities.city2}
            loading={loading}
            onCompare={(city1, city2) => {
              setCities({ city1, city2 });
              setGuideOpen(false); // los resultados quedan arriba, a la vista
            }}
          />

          {error && (
            <Alert
              type="error"
              showIcon
              title="No se pudo cargar el clima"
              description={error}
            />
          )}

          {/* Spinner grande solo en la primera carga (todavía no hay datos) */}
          {!data && loading && (
            <div className="panel loading-card">
              <Spin size="large" />
              <p>Consultando el clima...</p>
            </div>
          )}

          {/* En las cargas siguientes, las tarjetas actuales se atenúan */}
          {data && (
            <>
              <section className={loading ? 'cards is-loading' : 'cards'}>
                {data.cities.map((city) => (
                  <WeatherCard key={city.city} weather={city.current} />
                ))}
              </section>
              <ComparisonChart cities={data.cities} />
            </>
          )}
        </div>

        {/* La tabla es independiente del dashboard: tiene su propio filtro y sus propios datos */}
        <div className="view" hidden={view !== 'history'}>
          <HistoryTable refreshKey={historyVersion} />
        </div>

        {/* El chat también se oculta en vez de desmontarse: conserva la conversación abierta */}
        <div className="view" hidden={view !== 'assistant'}>
          <AssistantPanel refreshKey={historyVersion} />
        </div>
      </main>

      {/* Acceso flotante al asistente desde las otras pestañas (usa el mismo estado que la navbar) */}
      {view !== 'assistant' && (
        <FloatButton
          className="assistant-fab"
          type="primary"
          icon={<RobotOutlined />}
          tooltip="Pregúntele al asistente"
          aria-label="Abrir el asistente virtual"
          onClick={() => changeView('assistant')}
        />
      )}
    </>
  );
}
