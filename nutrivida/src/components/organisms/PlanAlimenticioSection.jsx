import { useState } from 'react';
import { registrarPlan } from '../../services/clinicaService';
import { fechaCL, hoyISO } from '../../utils/formatoClinico';
import { PlanVigenteCard } from '../molecules/PlanVigenteCard';

// Validaciones de ayuda en el navegador (el backend vuelve a validar y responde 400 por campo)
export const validarPlan = (datos, hoy = hoyISO()) => {
  const errores = {};
  if (!datos.fecha) errores.fecha = 'Ingresa la fecha del plan.';
  else if (datos.fecha > hoy) errores.fecha = 'La fecha no puede ser futura.';
  if (!datos.indicaciones.trim()) errores.indicaciones = 'Escribe las indicaciones del plan.';
  else if (datos.indicaciones.length > 4000) errores.indicaciones = 'Hasta 4000 caracteres.';
  return errores;
};

/**
 * Plan alimenticio del paciente (GET y POST /api/v1/pacientes/{id}/planes).
 * El plan vigente es el de fecha más reciente; los anteriores quedan como historial.
 */
export const PlanAlimenticioSection = ({ pacienteId, planes, onRegistrado }) => {
  const [formulario, setFormulario] = useState({ fecha: hoyISO(), indicaciones: '' });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const vigente = planes.find((p) => p.vigente);
  const anteriores = planes.filter((p) => !p.vigente);

  const cambiar = (e) => {
    const { name, value } = e.target;
    setFormulario((prev) => ({ ...prev, [name]: value }));
    setErrores((prev) => ({ ...prev, [name]: undefined }));
  };

  const registrar = async (e) => {
    e.preventDefault();
    setMensaje(null);
    const encontrados = validarPlan(formulario);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setGuardando(true);
    try {
      const nuevo = await registrarPlan(pacienteId, formulario);
      setMensaje({
        tipo: 'success',
        texto: nuevo.vigente ? 'Plan registrado: ahora es el plan vigente.' : 'Plan registrado en el historial.',
      });
      setFormulario({ fecha: hoyISO(), indicaciones: '' });
      onRegistrado();
    } catch (err) {
      setErrores(err.errores || {});
      setMensaje({ tipo: 'danger', texto: err.message });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <section className="card shadow-sm mb-4">
      <div className="card-body">
        <h2 className="h5">Plan alimenticio</h2>
        <PlanVigenteCard plan={vigente} />

        {anteriores.length > 0 && (
          <details className="mt-3">
            <summary className="small">Planes anteriores ({anteriores.length})</summary>
            <ul className="list-group list-group-flush mt-2">
              {anteriores.map((p) => (
                <li key={p.id} className="list-group-item px-0">
                  <div className="small text-muted">{fechaCL(p.fecha)}</div>
                  <div className="small" style={{ whiteSpace: 'pre-line' }}>{p.indicaciones}</div>
                </li>
              ))}
            </ul>
          </details>
        )}

        <h3 className="h6 mt-4">Registrar plan</h3>
        {mensaje && (
          <div className={`alert alert-${mensaje.tipo} py-2`} role={mensaje.tipo === 'danger' ? 'alert' : 'status'}>
            {mensaje.texto}
          </div>
        )}
        <form onSubmit={registrar} noValidate>
          <div className="mb-2" style={{ maxWidth: 220 }}>
            <label htmlFor="plan-fecha" className="form-label small mb-1">Fecha</label>
            <input
              id="plan-fecha"
              name="fecha"
              type="date"
              max={hoyISO()}
              className={`form-control form-control-sm ${errores.fecha ? 'is-invalid' : ''}`}
              value={formulario.fecha}
              onChange={cambiar}
            />
            {errores.fecha && <div className="invalid-feedback">{errores.fecha}</div>}
          </div>
          <div className="mb-2">
            <label htmlFor="plan-indicaciones" className="form-label small mb-1">Indicaciones</label>
            <textarea
              id="plan-indicaciones"
              name="indicaciones"
              rows={5}
              className={`form-control ${errores.indicaciones ? 'is-invalid' : ''}`}
              placeholder={'Desayuno: avena con fruta.\nAlmuerzo: legumbres 3 veces por semana.\nAgua: 2 litros al día.'}
              value={formulario.indicaciones}
              onChange={cambiar}
              maxLength={4000}
            />
            {errores.indicaciones && <div className="invalid-feedback">{errores.indicaciones}</div>}
          </div>
          <button type="submit" className="btn btn-success btn-sm" disabled={guardando}>
            {guardando ? 'Registrando...' : 'Registrar plan'}
          </button>
        </form>
      </div>
    </section>
  );
};
