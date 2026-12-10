// Datos clínicos del paciente contra el backend (/api/v1/pacientes/{id}/...). Todas exigen sesión (JWT).
// Ver: el propio paciente o el nutricionista que lo atiende. Registrar: solo ese nutricionista.
// Cualquier otra cuenta recibe 403, aunque intente entrar escribiendo la URL.
import { apiRequest } from './api';

const base = (pacienteId) => `/pacientes/${pacienteId}`;

// ---------- Ficha clínica ----------

export const verFicha = (pacienteId) => apiRequest(`${base(pacienteId)}/ficha`);

export const guardarFicha = (pacienteId, datos) =>
  apiRequest(`${base(pacienteId)}/ficha`, {
    metodo: 'PUT',
    cuerpo: {
      antecedentes: datos.antecedentes?.trim() || null,
      objetivo: datos.objetivo?.trim() || null,
    },
  });

// ---------- Mediciones ----------

// De la más antigua a la más reciente, con IMC, clasificación y variación respecto de la anterior
export const listarMediciones = (pacienteId) => apiRequest(`${base(pacienteId)}/mediciones`);

// El IMC no se envía: lo calcula el servidor
export const registrarMedicion = (pacienteId, datos) =>
  apiRequest(`${base(pacienteId)}/mediciones`, {
    metodo: 'POST',
    cuerpo: {
      fecha: datos.fecha,
      peso: Number(String(datos.peso).replace(',', '.')),
      talla: Number(String(datos.talla).replace(',', '.')),
      cintura: datos.cintura === '' || datos.cintura == null ? null : Number(String(datos.cintura).replace(',', '.')),
      notas: datos.notas?.trim() || null,
    },
  });

// ---------- Plan alimenticio ----------

// Del más reciente al más antiguo; el primero viene con vigente = true
export const listarPlanes = (pacienteId) => apiRequest(`${base(pacienteId)}/planes`);

export const registrarPlan = (pacienteId, datos) =>
  apiRequest(`${base(pacienteId)}/planes`, {
    metodo: 'POST',
    cuerpo: { fecha: datos.fecha, indicaciones: datos.indicaciones.trim() },
  });
