import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, beforeEach } from 'vitest';
import MiProgresoPage, { resumirProgreso } from './MiProgresoPage';
import { mockApi, iniciarSesionDePrueba } from '../mockApi';

const mediciones = [
  { id: 1, fecha: '2026-11-01', peso: 72.5, talla: 165, cintura: 90, imc: 26.6, clasificacionImc: 'Sobrepeso',
    variacionPeso: null, variacionImc: null, variacionCintura: null, notas: null, registradoPor: 'Nut. Carolina Fuentes M.' },
  { id: 2, fecha: '2026-12-01', peso: 70, talla: 165, cintura: 87, imc: 25.7, clasificacionImc: 'Sobrepeso',
    variacionPeso: -2.5, variacionImc: -0.9, variacionCintura: -3, notas: null, registradoPor: 'Nut. Carolina Fuentes M.' },
];

const renderPagina = () =>
  render(
    <MemoryRouter>
      <MiProgresoPage />
    </MemoryRouter>
  );

describe('MiProgresoPage (progreso del paciente)', () => {
  beforeEach(() => {
    iniciarSesionDePrueba({ id: 6, nombre: 'Paciente Prueba' });
  });

  it('muestra el peso actual, la variación desde el inicio y el plan vigente, pidiendo solo sus datos', async () => {
    const llamadas = mockApi({
      'GET /pacientes/6/ficha': { pacienteId: 6, paciente: 'Paciente Prueba', objetivo: 'Bajar 5 kg en 3 meses' },
      'GET /pacientes/6/mediciones': mediciones,
      'GET /pacientes/6/planes': [{ id: 1, fecha: '2026-12-01', indicaciones: 'Agua: 2 litros al día.', vigente: true }],
    });
    renderPagina();

    expect(await screen.findByText('70 kg')).toBeInTheDocument();
    expect(screen.getAllByText('−2,5 kg').length).toBeGreaterThan(0);
    expect(screen.getByText(/Bajar 5 kg en 3 meses/)).toBeInTheDocument();
    expect(screen.getByText('Agua: 2 litros al día.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /Peso de 72,5 kg a 70 kg/ })).toBeInTheDocument();
    expect(llamadas.mock.calls.every(([url]) => url.includes('/pacientes/6/'))).toBe(true);
  });

  it('sin mediciones muestra un aviso en vez del resumen', async () => {
    mockApi({
      'GET /pacientes/6/ficha': { pacienteId: 6, paciente: 'Paciente Prueba' },
      'GET /pacientes/6/mediciones': [],
      'GET /pacientes/6/planes': [],
    });
    renderPagina();

    expect(await screen.findByText(/Todavía no tienes mediciones/i)).toBeInTheDocument();
    expect(screen.getByText(/Todavía no hay un plan alimenticio/i)).toBeInTheDocument();
  });

  it('resumirProgreso calcula la variación entre la primera y la última medición', () => {
    expect(resumirProgreso([])).toBeNull();
    expect(resumirProgreso(mediciones)).toMatchObject({ variacionPeso: -2.5, variacionImc: -0.9 });
  });
});
