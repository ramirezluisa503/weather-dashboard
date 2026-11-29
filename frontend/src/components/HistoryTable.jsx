import { useState } from 'react';
import { Alert, Button, Input, Table, Tooltip } from 'antd';
import { DownloadOutlined } from '@ant-design/icons';
import { getExportUrl } from '../api/weatherApi';
import useWeatherHistory from '../hooks/useWeatherHistory';

const dateFormatter = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeStyle: 'short',
});

const COLUMNS = [
  { title: 'Ciudad', dataIndex: 'city', key: 'city' },
  {
    title: 'Temperatura',
    dataIndex: 'temperature',
    key: 'temperature',
    align: 'right',
    render: (value) => `${value.toFixed(1)} °C`,
  },
  {
    title: 'Humedad',
    dataIndex: 'humidity',
    key: 'humidity',
    align: 'right',
    render: (value) => `${value} %`,
  },
  {
    title: 'Viento',
    dataIndex: 'wind_speed',
    key: 'wind_speed',
    align: 'right',
    render: (value) => `${value.toFixed(1)} m/s`,
  },
  {
    title: 'Medición',
    dataIndex: 'timestamp',
    key: 'timestamp',
    render: (value) => dateFormatter.format(new Date(value)),
  },
];

export default function HistoryTable({ refreshKey }) {
  const [city, setCity] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const { rows, total, error, loading } = useWeatherHistory({
    city,
    page,
    pageSize,
    refreshKey,
  });

  const handleSearch = (value) => {
    setCity(value.trim());
    setPage(1);
  };

  const handleTableChange = (pagination) => {
    if (pagination.pageSize !== pageSize) {
      setPageSize(pagination.pageSize);
      setPage(1);
    } else {
      setPage(pagination.current);
    }
  };

  // El archivo trae TODAS las mediciones del filtro actual, no solo las de la página visible
  const downloadHelp = city
    ? `Descarga todas las mediciones de ${city} (no solo las de esta página) en un archivo CSV, que se abre con Excel o Google Sheets.`
    : 'Descarga todas las mediciones guardadas (no solo las de esta página) en un archivo CSV, que se abre con Excel o Google Sheets.';

  return (
    <section className="history-card panel">
      <header className="history-card__header">
        <div className="history-card__intro">
          <h2>Histórico de mediciones</h2>
          <p>
            Aquí encuentra todas las mediciones guardadas: las que la página registra sola cada 10 minutos
            y las de cada ciudad que usted compare. Puede buscar una ciudad, pasar de página y descargar
            los datos para analizarlos en Excel.
          </p>
        </div>
        <div className="history-card__actions">
          <Input.Search
            placeholder="Buscar una ciudad"
            allowClear
            maxLength={100}
            onSearch={handleSearch}
            aria-label="Buscar una ciudad"
          />
          <Tooltip title={downloadHelp}>
            <Button icon={<DownloadOutlined />} href={getExportUrl(city)}>
              {city ? `Descargar ${city} (CSV)` : 'Descargar para Excel (CSV)'}
            </Button>
          </Tooltip>
        </div>
      </header>

      {error && (
        <Alert
          type="error"
          showIcon
          title="No se pudo cargar el histórico"
          description={error}
        />
      )}

      <Table
        rowKey="id"
        columns={COLUMNS}
        dataSource={rows}
        loading={loading}
        size="middle"
        scroll={{ x: 640 }}
        onChange={handleTableChange}
        locale={{
          // Con error no se dice "no hay mediciones" (sí las hay; no se pudieron cargar): basta el aviso rojo
          emptyText: error
            ? 'No se pudieron mostrar las mediciones.'
            : city
            ? `No hay mediciones de "${city}". Las ciudades se guardan cuando las compara en la pestaña Comparación.`
            : 'Todavía no hay mediciones guardadas.',
        }}
        pagination={{
          current: page,
          pageSize,
          total,
          showSizeChanger: true,
          pageSizeOptions: [10, 20, 50],
          showTotal: (count) => `${count} mediciones`,
        }}
      />
    </section>
  );
}
