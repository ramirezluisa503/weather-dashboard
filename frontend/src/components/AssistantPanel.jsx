import { useEffect, useRef, useState } from 'react';
import { Alert, Button, Input, Popconfirm, Select, Spin, Tag } from 'antd';
import { DeleteOutlined, PlusOutlined, SendOutlined } from '@ant-design/icons';
import useChat from '../hooks/useChat';
import CityAvailability from './CityAvailability';

const SUGGESTIONS = [
  '¿Cuál es la temperatura promedio de Bogotá?',
  '¿Cuál fue la humedad máxima en Medellín?',
  'Muestre las últimas 5 mediciones de Cali',
  '¿Cuál fue la temperatura mínima en Pereira?',
];

// El LLM marca **negritas** con Markdown: se convierten a <strong> SIN usar HTML (seguro contra XSS)
function renderText(text) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={index}>{part.slice(2, -2)}</strong>
    ) : (
      part
    ),
  );
}

// Resumen corto de una tool: ciudad · operación · registros usados
function toolSummary(tool) {
  if (tool.is_error) return 'argumentos inválidos';
  const { arguments: args, result } = tool;
  const parts = [args.ciudad, args.operacion && `${args.operacion} de ${args.metrica}`];
  const count = result.registros_usados ?? result.total_registros;
  if (count !== undefined) parts.push(`${count} registros`);
  return parts.filter(Boolean).join(' · ');
}

// Qué entiende el asistente y qué no: el usuario lo sabe ANTES de preguntar
function HelpBox() {
  return (
    <div className="assistant-help">
      <h3 className="assistant-help__title">💡 ¿Qué le puedo preguntar?</h3>
      <div className="assistant-help__columns">
        <div>
          <h4>✅ Puede preguntar</h4>
          <ul>
            <li>Promedio, máximo o mínimo de temperatura, humedad o viento</li>
            <li>Las últimas mediciones de una ciudad</li>
            <li>Un rango de fechas (“esta semana”, “el 28 de noviembre”)</li>
          </ul>
        </div>
        <div>
          <h4>❌ No puedo responder</h4>
          <ul>
            <li>Pronósticos (“¿lloverá mañana?”)</li>
            <li>Ciudades sin mediciones guardadas</li>
            <li>Temas que no son del clima</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

// Ancho de la columna de conversaciones (ajustable arrastrando la línea divisoria)
const SIDEBAR_DEFAULT = 260;
const SIDEBAR_MIN = 180;
const SIDEBAR_MAX = 420;
const KEYBOARD_STEP = 16;
const clampWidth = (width) => Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, width));

// Papelera con confirmación (las conversaciones son compartidas: borrar no se puede deshacer)
function DeleteConversationButton({ onConfirm, disabled, className }) {
  return (
    <Popconfirm
      title="¿Eliminar esta conversación?"
      description="Se borrarán sus mensajes. No se puede deshacer."
      okText="Eliminar"
      cancelText="Cancelar"
      okButtonProps={{ danger: true }}
      onConfirm={onConfirm}
      disabled={disabled}
    >
      <Button
        type="text"
        size="small"
        className={className}
        icon={<DeleteOutlined />}
        disabled={disabled}
        aria-label="Eliminar conversación"
        title="Eliminar conversación"
      />
    </Popconfirm>
  );
}

function ToolCalls({ tools }) {
  if (!tools?.length) return null;
  return (
    <details className="tool-calls">
      <summary>
        🛠️ {tools.length === 1 ? '1 herramienta usada' : `${tools.length} herramientas usadas`}
      </summary>
      <ul>
        {tools.map((tool, index) => (
          <li key={index}>
            <Tag color={tool.is_error ? 'error' : 'processing'}>{tool.name}</Tag>
            <span>{toolSummary(tool)}</span>
            <pre>{JSON.stringify({ argumentos: tool.arguments, resultado: tool.result }, null, 2)}</pre>
          </li>
        ))}
      </ul>
    </details>
  );
}

export default function AssistantPanel({ refreshKey }) {
  const {
    conversations,
    activeId,
    messages,
    thinking,
    error,
    openConversation,
    startConversation,
    sendMessage,
    deleteConversation,
  } = useChat();
  const [draft, setDraft] = useState('');
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT);
  const [resizing, setResizing] = useState(false);
  const dragRef = useRef(null); // { startX, startWidth } mientras se arrastra
  const messagesRef = useRef(null);
  const inputRef = useRef(null);

  // Al llegar un mensaje nuevo, baja al final de la conversación
  useEffect(() => {
    const box = messagesRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages, thinking]);

  const handleSend = async (text = draft) => {
    const question = text.trim();
    if (!question || thinking) return;
    setDraft('');
    const ok = await sendMessage(question);
    if (!ok) setDraft(question); // si falló, la pregunta vuelve al input para reintentar
  };

  // Clic en una ciudad de la lista: escribe una pregunta de ejemplo (el usuario la revisa y la envía)
  const handleAsk = (question) => {
    setDraft(question);
    inputRef.current?.focus();
  };

  // ----- Línea divisoria ajustable (mouse, dedo o teclado) -----
  const handleResizeStart = (event) => {
    event.preventDefault(); // evita seleccionar texto al arrastrar
    event.currentTarget.setPointerCapture(event.pointerId); // sigue el puntero aunque salga de la línea
    dragRef.current = { startX: event.clientX, startWidth: sidebarWidth };
    setResizing(true);
  };

  const handleResizeMove = (event) => {
    if (!dragRef.current) return;
    const { startX, startWidth } = dragRef.current;
    setSidebarWidth(clampWidth(startWidth + event.clientX - startX));
  };

  const handleResizeEnd = () => {
    dragRef.current = null;
    setResizing(false);
  };

  const handleResizeKey = (event) => {
    if (event.key === 'ArrowLeft') setSidebarWidth((width) => clampWidth(width - KEYBOARD_STEP));
    else if (event.key === 'ArrowRight') setSidebarWidth((width) => clampWidth(width + KEYBOARD_STEP));
    else if (event.key === 'Home') setSidebarWidth(SIDEBAR_DEFAULT);
    else return;
    event.preventDefault();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  const conversationOptions = conversations.map((c) => ({ value: c.id, label: c.title || 'Sin título' }));

  return (
    <div className="assistant-layout">
      <CityAvailability refreshKey={refreshKey} onAsk={handleAsk} />

      {/* El ancho va en una variable CSS: así el diseño de celular (una columna) sigue mandando */}
      <section
        className={resizing ? 'assistant panel is-resizing' : 'assistant panel'}
        style={{ '--sidebar-width': `${sidebarWidth}px` }}
      >
        <div
          className="assistant__resizer"
          role="separator"
          aria-orientation="vertical"
          aria-label="Ajustar el ancho de la lista de conversaciones"
          aria-valuemin={SIDEBAR_MIN}
          aria-valuemax={SIDEBAR_MAX}
          aria-valuenow={sidebarWidth}
          tabIndex={0}
          title="Arrastre para ajustar el ancho · doble clic para restablecer"
          onPointerDown={handleResizeStart}
          onPointerMove={handleResizeMove}
          onPointerUp={handleResizeEnd}
          onPointerCancel={handleResizeEnd}
          onDoubleClick={() => setSidebarWidth(SIDEBAR_DEFAULT)}
          onKeyDown={handleResizeKey}
        />

        {/* PC: lista de conversaciones a la izquierda */}
        <aside className="assistant__sidebar">
          <Button type="primary" icon={<PlusOutlined />} block onClick={startConversation}>
            Nueva conversación
          </Button>
          {conversations.length === 0 ? (
            <p className="assistant__hint">Aún no hay conversaciones.</p>
          ) : (
            <ul className="assistant__conversations">
              {conversations.map((conversation) => (
                <li key={conversation.id} className="conversation-item">
                  <button
                    type="button"
                    className={conversation.id === activeId ? 'conversation is-active' : 'conversation'}
                    onClick={() => openConversation(conversation.id)}
                    title={conversation.title}
                  >
                    {conversation.title || 'Sin título'}
                  </button>
                  {/* No se puede borrar la conversación abierta mientras el agente está respondiendo */}
                  <DeleteConversationButton
                    className="conversation-item__delete"
                    disabled={thinking && conversation.id === activeId}
                    onConfirm={() => deleteConversation(conversation.id)}
                  />
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* Celular: botón y selector en lugar de la lista */}
        <div className="assistant__mobile-bar">
          <Button icon={<PlusOutlined />} onClick={startConversation} aria-label="Nueva conversación" />
          <Select
            placeholder="Conversaciones anteriores"
            value={activeId ?? undefined}
            onChange={openConversation}
            options={conversationOptions}
          />
          {activeId && (
            <DeleteConversationButton disabled={thinking} onConfirm={() => deleteConversation(activeId)} />
          )}
        </div>

        <div className="assistant__chat">
          <header className="assistant__header">
            <h2>Asistente del clima</h2>
            <p>Responde solo con las mediciones guardadas en la página: nunca inventa cifras.</p>
          </header>

          <div className="assistant__messages" ref={messagesRef}>
            {messages.length === 0 && !thinking && (
              <div className="assistant__empty">
                <HelpBox />
                <div className="assistant__suggestions">
                  {SUGGESTIONS.map((suggestion) => (
                    <Button key={suggestion} onClick={() => handleSend(suggestion)}>
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message) => (
              <div
                key={message.id}
                className={`chat-message chat-message--${message.role}${message.is_error ? ' chat-message--error' : ''}`}
              >
                <div className="chat-message__bubble">{renderText(message.content)}</div>
                {message.role === 'assistant' && <ToolCalls tools={message.tool_calls} />}
              </div>
            ))}

            {thinking && (
              <div className="chat-message chat-message--assistant">
                <div className="chat-message__bubble chat-message__thinking">
                  <Spin size="small" /> El asistente está consultando los datos…
                </div>
              </div>
            )}
          </div>

          {error && <Alert type="error" showIcon title={error} />}

          <div className="assistant__composer">
            <Input.TextArea
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Escriba su pregunta… (Enter para enviar, Shift + Enter para salto de línea)"
              autoSize={{ minRows: 1, maxRows: 4 }}
              maxLength={1000}
              disabled={thinking}
              aria-label="Pregunta para el asistente"
            />
            <Button
              type="primary"
              icon={<SendOutlined />}
              onClick={() => handleSend()}
              loading={thinking}
              disabled={!draft.trim()}
            >
              Enviar
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
