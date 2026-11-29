const VIEWS = [
  { value: 'comparison', label: 'Comparación' },
  { value: 'history', label: 'Histórico' },
  { value: 'assistant', label: 'Asistente' },
];

const STATUS_LABELS = {
  open: 'En vivo',
  reconnecting: 'Reconectando…',
  connecting: 'Conectando…',
};

// Navbar tipo cápsula: logo a la izquierda, enlaces de las vistas al centro y estado en vivo a la derecha
export default function Navbar({ view, onViewChange, socketStatus, historyBadge = 0 }) {
  return (
    <nav className="navbar" aria-label="Navegación principal">
      <div className="navbar__brand">
        <span className="navbar__logo">
          <img src="/icons/termometro.svg" alt="" />
        </span>
        <span className="navbar__title">Weather Dashboard</span>
      </div>

      <ul className="navbar__links">
        {VIEWS.map(({ value, label }) => {
          const isActive = view === value;
          // Contador discreto de mediciones nuevas (como los "no leídos"): se borra al abrir el Histórico
          const badge = value === 'history' && historyBadge > 0 ? historyBadge : 0;
          return (
            <li key={value}>
              <button
                type="button"
                className={isActive ? 'navbar__link is-active' : 'navbar__link'}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onViewChange(value)}
              >
                {label}
                {badge > 0 && (
                  <span className="navbar__badge" aria-label={`${badge} mediciones nuevas`}>
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {/* Estado real de la conexión WebSocket */}
      <span className="live-pill" title={STATUS_LABELS[socketStatus]}>
        <span className={`live-dot live-dot--${socketStatus}`} />
        <span className="live-pill__text">{STATUS_LABELS[socketStatus]}</span>
      </span>
    </nav>
  );
}
