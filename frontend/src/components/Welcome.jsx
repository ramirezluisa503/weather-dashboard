import { Button } from 'antd';
import { QuestionCircleOutlined, UpOutlined } from '@ant-design/icons';

// Guía de la pestaña Comparación: explica la página en lenguaje sencillo.
// Se oculta al comparar (los resultados quedan a la vista) y el usuario puede volver a abrirla
// con "¿Cómo funciona?". Al recargar la página vuelve a aparecer completa. El estado lo maneja App.

const STEPS = [
  'Escriba dos ciudades',
  'Presione "Comparar"',
  'Vea cuál está más caliente, húmeda o ventosa',
];

export default function Welcome({ open, onOpenChange, onNavigate }) {
  if (!open) {
    return (
      <div className="welcome-compact">
        <p>
          ☀️ <strong>El clima de dos ciudades, lado a lado</strong> · Se actualiza solo cada 10 minutos
        </p>
        <Button shape="round" icon={<QuestionCircleOutlined />} onClick={() => onOpenChange(true)} aria-expanded={false}>
          ¿Cómo funciona?
        </Button>
      </div>
    );
  }

  return (
    <section className="welcome panel" aria-labelledby="welcome-title">
      <div className="welcome__header">
        <h1 id="welcome-title" className="welcome__title">
          ☀️ ¿Cómo está el clima en dos ciudades al mismo tiempo?
        </h1>
        <Button type="text" icon={<UpOutlined />} onClick={() => onOpenChange(false)} aria-expanded>
          Ocultar guía
        </Button>
      </div>
      <p className="welcome__text">
        Escriba dos ciudades y le mostramos su temperatura, qué tan húmedo está el aire y la velocidad
        del viento, una al lado de la otra. Los datos vienen de un servicio meteorológico internacional
        (OpenWeather) y se actualizan solos cada 10 minutos, sin que tenga que recargar la página.
      </p>

      <ol className="welcome__steps">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>

      {/* Dentro de un <button> solo va contenido "en línea": por eso <span> y no <h2>/<p> */}
      <div className="welcome__features">
        <article className="feature">
          <span className="feature__title">🔄 Siempre al día</span>
          <span className="feature__text">
            La información se actualiza sola cada 10 minutos y le muestra un aviso cuando cambian las
            ciudades que está comparando.
          </span>
        </article>

        <button type="button" className="feature feature--link" onClick={() => onNavigate('history')}>
          <span className="feature__title">📋 Mediciones anteriores</span>
          <span className="feature__text">
            Vea todas las mediciones guardadas y descárguelas para abrirlas en Excel.
          </span>
          <span className="feature__cta">Ver mediciones →</span>
        </button>

        <button type="button" className="feature feature--link" onClick={() => onNavigate('assistant')}>
          <span className="feature__title">💬 Pregúntele al asistente</span>
          <span className="feature__text">
            Escríbale con sus palabras, por ejemplo “¿Cuál fue la temperatura más alta en Bogotá?”, y le
            responde con los datos guardados.
          </span>
          <span className="feature__cta">Abrir asistente →</span>
        </button>
      </div>
    </section>
  );
}
