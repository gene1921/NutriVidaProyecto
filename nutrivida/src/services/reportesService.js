// Reportes del panel administrativo contra el backend (/api/v1/reportes, solo ADMIN).
// Las respuestas traen solo conteos y datos de los profesionales: nada personal ni clínico de los pacientes.
import { apiRequest } from './api';

// GET /reportes/atenciones?desde=AAAA-MM-DD&hasta=AAAA-MM-DD
export const obtenerReporteAtenciones = ({ desde, hasta } = {}) => {
  const params = new URLSearchParams();
  if (desde) params.set('desde', desde);
  if (hasta) params.set('hasta', hasta);
  const query = params.toString();
  return apiRequest(`/reportes/atenciones${query ? `?${query}` : ''}`);
};

// GET /reportes/criticos?dias=14 -> disponibilidad real de cada nutricionista en los próximos días
export const obtenerItemsCriticos = (dias = 14) => apiRequest(`/reportes/criticos?dias=${dias}`);

// Fecha local en formato AAAA-MM-DD (toISOString usaría UTC y en Chile puede cambiar el día)
export const fechaISO = (fecha) => {
  const d = new Date(fecha);
  const dos = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
};

// Período por defecto del filtro: 30 días hacia atrás y 30 hacia adelante (igual que el backend)
export const periodoPorDefecto = (hoy = new Date()) => {
  const desde = new Date(hoy);
  desde.setDate(desde.getDate() - 30);
  const hasta = new Date(hoy);
  hasta.setDate(hasta.getDate() + 30);
  return { desde: fechaISO(desde), hasta: fechaISO(hasta) };
};
