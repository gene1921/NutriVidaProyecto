import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AdminReportes, calcularReporte } from './AdminReportes';
import { mockApi, iniciarSesionDePrueba } from '../../../mockApi';

const reporte = {
  desde: '2026-11-01',
  hasta: '2026-12-31',
  totalSolicitudes: 5,
  porEstado: { Pendiente: 1, Confirmada: 1, Reprogramada: 0, Atendida: 2, 'No asistió': 1, Cancelada: 0, Rechazada: 0 },
  atendidas: 2,
  noAsistio: 1,
  tasaInasistencia: 33.3,
  porMes: [{ mes: '2026-11', solicitudes: 3, atendidas: 2, noAsistio: 1 }, { mes: '2026-12', solicitudes: 2, atendidas: 0, noAsistio: 0 }],
  porNutricionista: [{ codigo: 'NUT001', nombre: 'Nut. Carolina Fuentes M.', solicitudes: 5, atendidas: 2, noAsistio: 1, tasaInasistencia: 33.3 }],
};

describe('AdminReportes (datos del backend)', () => {
  it('muestra la tasa de inasistencia, los meses y la distribución por nutricionista', async () => {
    iniciarSesionDePrueba({ rol: 'ADMIN' });
    mockApi({ 'GET /reportes/atenciones': reporte });

    render(<AdminReportes citas={[]} />);

    expect(await screen.findByText('Tasa de inasistencia')).toBeInTheDocument();
    expect(screen.getAllByText('33,3 %').length).toBeGreaterThan(0);
    expect(screen.getByText('2026-11')).toBeInTheDocument();
    expect(screen.getByText('Nut. Carolina Fuentes M.')).toBeInTheDocument();
  });

  it('filtra por fechas: vuelve a pedir el reporte con el período elegido', async () => {
    iniciarSesionDePrueba({ rol: 'ADMIN' });
    const llamadas = mockApi({ 'GET /reportes/atenciones': reporte });
    render(<AdminReportes citas={[]} />);
    await screen.findByText('Tasa de inasistencia');

    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-10-01' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-10-31' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ver reporte' }));

    await screen.findByText('Tasa de inasistencia');
    const ultimaUrl = llamadas.mock.calls.at(-1)[0];
    expect(ultimaUrl).toMatch(/desde=2026-10-01&hasta=2026-10-31$/);
  });

  it('no consulta si "hasta" es anterior a "desde" y lo avisa', async () => {
    iniciarSesionDePrueba({ rol: 'ADMIN' });
    const llamadas = mockApi({ 'GET /reportes/atenciones': reporte });
    render(<AdminReportes citas={[]} />);
    await screen.findByText('Tasa de inasistencia');
    const antes = llamadas.mock.calls.length;

    fireEvent.change(screen.getByLabelText('Desde'), { target: { value: '2026-12-10' } });
    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-12-01' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ver reporte' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('posterior');
    expect(llamadas.mock.calls.length).toBe(antes);
  });

  it('calcularReporte suma ingresos de citas confirmadas o atendidas', () => {
    const r = calcularReporte([
      { estado: 'Confirmada', precio: 35000, servicio: 'Consulta' },
      { estado: 'Atendida', precio: 20000, servicio: 'Consulta' },
      { estado: 'Cancelada', precio: 99999, servicio: 'Otro' },
    ]);
    expect(r.ingresosConfirmados).toBe(55000);
    expect(r.servicioTop).toBe('Consulta');
  });
});
