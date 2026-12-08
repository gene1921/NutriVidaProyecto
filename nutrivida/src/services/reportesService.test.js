import { describe, it, expect } from 'vitest';
import { obtenerReporteAtenciones, obtenerItemsCriticos, fechaISO, periodoPorDefecto } from './reportesService';
import { mockApi, iniciarSesionDePrueba } from '../mockApi';

describe('reportesService (GET /api/v1/reportes/*)', () => {
  it('pide el reporte de atenciones con el período como parámetros y con el token', async () => {
    iniciarSesionDePrueba({ rol: 'ADMIN', token: 'token-admin' });
    const llamadas = mockApi({ 'GET /reportes/atenciones': { totalSolicitudes: 3 } });

    const reporte = await obtenerReporteAtenciones({ desde: '2026-11-01', hasta: '2026-11-30' });

    expect(reporte.totalSolicitudes).toBe(3);
    const [url, opciones] = llamadas.mock.calls[0];
    expect(url).toMatch(/\/api\/v1\/reportes\/atenciones\?desde=2026-11-01&hasta=2026-11-30$/);
    expect(opciones.headers.Authorization).toBe('Bearer token-admin');
  });

  it('un rol que no es ADMIN recibe el 403 del backend', async () => {
    iniciarSesionDePrueba({ rol: 'PACIENTE' });
    mockApi({ 'GET /reportes/criticos': { status: 403, body: { estado: 403, mensaje: 'No tienes permiso.' } } });

    await expect(obtenerItemsCriticos(7)).rejects.toMatchObject({ estado: 403, message: 'No tienes permiso.' });
  });

  it('arma las fechas en hora local y el período por defecto de ±30 días', () => {
    expect(fechaISO(new Date(2026, 11, 8, 0, 30))).toBe('2026-12-08');
    expect(periodoPorDefecto(new Date(2026, 11, 8))).toEqual({ desde: '2026-11-08', hasta: '2027-01-07' });
  });
});
