import { useEffect, useState } from 'react';
import { guardarFicha } from '../../services/clinicaService';

/**
 * Antecedentes y objetivo del paciente (PUT /api/v1/pacientes/{id}/ficha).
 * Solo el nutricionista que atiende al paciente puede guardarla: el backend responde 403 a cualquier otro.
 */
export const FichaClinicaSection = ({ pacienteId, ficha, onGuardada }) => {
  const [formulario, setFormulario] = useState({ antecedentes: '', objetivo: '' });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null); // { tipo, texto }

  useEffect(() => {
    setFormulario({ antecedentes: ficha?.antecedentes || '', objetivo: ficha?.objetivo || '' });
  }, [ficha]);

  const cambiar = (e) => {
    const { name, value } = e.target;
    setFormulario((prev) => ({ ...prev, [name]: value }));
    setErrores((prev) => ({ ...prev, [name]: undefined }));
  };

  const guardar = async (e) => {
    e.preventDefault();
    setMensaje(null);
    const encontrados = {};
    if (formulario.antecedentes.length > 2000) encontrados.antecedentes = 'Hasta 2000 caracteres.';
    if (formulario.objetivo.length > 300) encontrados.objetivo = 'Hasta 300 caracteres.';
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setGuardando(true);
    try {
      const guardada = await guardarFicha(pacienteId, formulario);
      onGuardada(guardada);
      setMensaje({ tipo: 'success', texto: 'Ficha clínica guardada.' });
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
        <h2 className="h5">Ficha clínica</h2>
        {ficha?.actualizadoEn && (
          <p className="small text-muted">
            Última actualización: {ficha.actualizadoEn} por {ficha.actualizadoPor}
          </p>
        )}
        {mensaje && (
          <div className={`alert alert-${mensaje.tipo} py-2`} role={mensaje.tipo === 'danger' ? 'alert' : 'status'}>
            {mensaje.texto}
          </div>
        )}
        <form onSubmit={guardar} noValidate>
          <div className="mb-3">
            <label htmlFor="ficha-objetivo" className="form-label">Objetivo del tratamiento</label>
            <input
              id="ficha-objetivo"
              name="objetivo"
              className={`form-control ${errores.objetivo ? 'is-invalid' : ''}`}
              placeholder="Ej: bajar 5 kg en 3 meses"
              value={formulario.objetivo}
              onChange={cambiar}
              maxLength={300}
            />
            {errores.objetivo && <div className="invalid-feedback">{errores.objetivo}</div>}
          </div>
          <div className="mb-3">
            <label htmlFor="ficha-antecedentes" className="form-label">Antecedentes</label>
            <textarea
              id="ficha-antecedentes"
              name="antecedentes"
              rows={4}
              className={`form-control ${errores.antecedentes ? 'is-invalid' : ''}`}
              placeholder="Enfermedades, alergias, medicamentos, hábitos..."
              value={formulario.antecedentes}
              onChange={cambiar}
              maxLength={2000}
            />
            {errores.antecedentes && <div className="invalid-feedback">{errores.antecedentes}</div>}
          </div>
          <button type="submit" className="btn btn-success" disabled={guardando}>
            {guardando ? 'Guardando...' : 'Guardar ficha'}
          </button>
        </form>
      </div>
    </section>
  );
};
