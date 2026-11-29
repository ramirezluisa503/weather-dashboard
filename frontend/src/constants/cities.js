// Ciudades sugeridas: autocompletado del buscador (Comparación) y lista "aún sin datos" del asistente.
// Un solo lugar para no repetir la lista en dos componentes (DRY).
export const SUGGESTED_CITIES = [
  'Bogota',
  'Medellin',
  'Cali',
  'Barranquilla',
  'Cartagena',
  'Bucaramanga',
  'Pereira',
  'Manizales',
  'Santa Marta',
  'Leticia',
  'Madrid',
  'Lima',
  'Buenos Aires',
  'London',
  'Tokyo',
  'New York',
];

// Para comparar nombres sin importar mayúsculas ni tildes ("Bogotá" = "bogota")
export const normalizeCityName = (name) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase();
