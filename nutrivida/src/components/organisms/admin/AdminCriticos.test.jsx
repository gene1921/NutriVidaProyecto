import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AdminCriticos } from './AdminCriticos';
import { mockApi, iniciarSesionDePrueba } from '../../../mockApi';

const respuesta = {
  desde: '2026-12-08',
  hasta: '2026-12-21',
  umbralBloquesLibres: 10,
  umbralOcupacion: 80,
  items: [
    { codigo: 'NUT002', nombre: 'Nut. Rodrigo Sepúlveda A.', dias: 'Martes, Jueves, Sábado', horario: '09:00 – 14:00', horasJornada: 5,
      bloquesOfertados: 20, bloquesOcupados: 12, bloquesDisponibles: 8, ocupacion: 60, critico: true, motivo: 'Quedan 8 bloques libres' },
    { codigo: 'NUT001', nombre: 'Nut. Carolina Fuentes M.', dias: 'Lunes, Miércoles, Viernes', horario: '09:00 – 17:00', horasJornada: 8,
      bloquesOfertados: 96, bloquesOcupados: 4, bloquesDisponibles: 92, ocupacion: 4.2, critico: false, motivo: null },
  ],
};

describe('AdminCriticos (disponibilidad real del backend)', () => {
  it('marca como crítico al nutricionista con pocos bloques libres y muestra el motivo', async () => {
    iniciarSesionDePrueba({ rol: 'ADMIN' });
    mockApi({ 'GET /reportes/criticos': respuesta });

    render(<AdminCriticos />);

    expect(await screen.findByText('Quedan 8 bloques libres')).toBeInTheDocument();
    expect(screen.getByText('8 de 20 bloques libres')).toHaveClass('bg-danger');
    expect(screen.getByText('92 de 96 bloques libres')).toHaveClass('bg-success');
    expect(screen.getByText(/1 nutricionista\(s\) en situación crítica/)).toBeInTheDocument();
  });

  it('al cambiar el período vuelve a consultar con los días elegidos', async () => {
    iniciarSesionDePrueba({ rol: 'ADMIN' });
    const llamadas = mockApi({ 'GET /reportes/criticos': respuesta });
    render(<AdminCriticos />);
    await screen.findByText('Quedan 8 bloques libres');

    fireEvent.change(screen.getByLabelText('Revisar'), { target: { value: '7' } });

    await waitFor(() => expect(llamadas.mock.calls.at(-1)[0]).toMatch(/\/reportes\/criticos\?dias=7$/));
  });

  it('si el backend no responde muestra el error', async () => {
    render(<AdminCriticos />);
    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cargar la disponibilidad');
  });
});
