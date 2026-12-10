import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, it, expect, beforeEach } from 'vitest';
import FichaPacientePage from './FichaPacientePage';
import { mockApi, iniciarSesionDePrueba } from '../mockApi';
import { validarMedicion } from '../components/organisms/MedicionesSection';
import { validarPlan } from '../components/organisms/PlanAlimenticioSection';

const ficha = {
  pacienteId: 6,
  paciente: 'Paciente Prueba',
  rut: '18795997-7',
  antecedentes: 'Alergia a los frutos secos.',
  objetivo: 'Bajar 5 kg en 3 meses',
  actualizadoPor: 'Nut. Carolina Fuentes M.',
  actualizadoEn: '07-12-2026 18:30',
};

const medicion = {
  id: 1, fecha: '2026-12-01', peso: 72.5, talla: 165, cintura: 90, imc: 26.6, clasificacionImc: 'Sobrepeso',
  variacionPeso: null, variacionImc: null, variacionCintura: null, notas: 'Primer control', registradoPor: 'Nut. Carolina Fuentes M.',
};

const plan = { id: 1, fecha: '2026-12-01', indicaciones: 'Desayuno: avena con fruta.', vigente: true, registradoPor: 'Nut. Carolina Fuentes M.' };

const renderPagina = () =>
  render(
    <MemoryRouter initialEntries={['/agenda/paciente/6']}>
      <Routes>
        <Route path="/agenda/paciente/:id" element={<FichaPacientePage />} />
      </Routes>
    </MemoryRouter>
  );

describe('FichaPacientePage (ficha clínica del paciente para su nutricionista)', () => {
  beforeEach(() => {
    iniciarSesionDePrueba({ id: 3, nombre: 'Nut. Carolina Fuentes M.', rol: 'NUTRICIONISTA' });
  });

  it('carga la ficha, las mediciones y el plan vigente del paciente', async () => {
    mockApi({
      'GET /pacientes/6/ficha': ficha,
      'GET /pacientes/6/mediciones': [medicion],
      'GET /pacientes/6/planes': [plan],
    });
    renderPagina();

    expect(await screen.findByRole('heading', { name: 'Paciente Prueba' })).toBeInTheDocument();
    expect(await screen.findByDisplayValue('Bajar 5 kg en 3 meses')).toBeInTheDocument();
    expect(screen.getByText('Sobrepeso')).toBeInTheDocument();
    expect(screen.getByText('Desayuno: avena con fruta.')).toBeInTheDocument();
  });

  it('muestra un aviso si el backend responde 403 (no es paciente de su agenda)', async () => {
    mockApi({
      'GET /pacientes/6/ficha': { status: 403, body: { mensaje: 'Solo el paciente y su nutricionista pueden ver sus datos clínicos.' } },
      'GET /pacientes/6/mediciones': [],
      'GET /pacientes/6/planes': [],
    });
    renderPagina();

    expect(await screen.findByText(/no tiene citas en tu agenda/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Guardar ficha/i })).not.toBeInTheDocument();
  });

  it('registra una medición con POST y no envía el IMC (lo calcula el servidor)', async () => {
    const llamadas = mockApi({
      'GET /pacientes/6/ficha': ficha,
      'GET /pacientes/6/mediciones': [],
      'GET /pacientes/6/planes': [],
      'POST /pacientes/6/mediciones': { ...medicion, id: 2, peso: 70, imc: 25.7, variacionPeso: -2.5 },
    });
    renderPagina();
    const usuario = userEvent.setup();

    await usuario.type(await screen.findByLabelText('Peso (kg)'), '70');
    await usuario.type(screen.getByLabelText('Talla (cm)'), '165');
    await usuario.click(screen.getByRole('button', { name: /Registrar medición/i }));

    expect(await screen.findByText(/Medición registrada: IMC 25.7/)).toBeInTheDocument();
    const post = llamadas.mock.calls.find(([, opciones]) => opciones.method === 'POST');
    const cuerpo = JSON.parse(post[1].body);
    expect(cuerpo).toMatchObject({ peso: 70, talla: 165, cintura: null });
    expect(cuerpo).not.toHaveProperty('imc');
  });

  it('no envía la medición si falta el peso', async () => {
    const llamadas = mockApi({
      'GET /pacientes/6/ficha': ficha,
      'GET /pacientes/6/mediciones': [],
      'GET /pacientes/6/planes': [],
    });
    renderPagina();
    const usuario = userEvent.setup();

    await usuario.type(await screen.findByLabelText('Talla (cm)'), '165');
    await usuario.click(screen.getByRole('button', { name: /Registrar medición/i }));

    expect(screen.getByText('Ingresa un peso entre 2 y 400 kg.')).toBeInTheDocument();
    expect(llamadas.mock.calls.some(([, o]) => o.method === 'POST')).toBe(false);
  });
});

describe('validaciones de mediciones y planes', () => {
  it('validarMedicion rechaza fecha futura, peso y talla fuera de rango', () => {
    const errores = validarMedicion({ fecha: '2026-12-31', peso: '0', talla: '300', cintura: '', notas: '' }, '2026-12-09');
    expect(errores).toHaveProperty('fecha');
    expect(errores).toHaveProperty('peso');
    expect(errores).toHaveProperty('talla');
    expect(validarMedicion({ fecha: '2026-12-09', peso: '72,5', talla: '165', cintura: '88', notas: '' }, '2026-12-09')).toEqual({});
  });

  it('validarPlan exige indicaciones y una fecha que no sea futura', () => {
    expect(validarPlan({ fecha: '2026-12-10', indicaciones: '  ' }, '2026-12-09')).toEqual({
      fecha: 'La fecha no puede ser futura.',
      indicaciones: 'Escribe las indicaciones del plan.',
    });
    expect(validarPlan({ fecha: '2026-12-09', indicaciones: 'Agua: 2 litros al día.' }, '2026-12-09')).toEqual({});
  });
});
