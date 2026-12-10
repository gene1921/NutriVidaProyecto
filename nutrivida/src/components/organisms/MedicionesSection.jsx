import { useState } from 'react';
import { registrarMedicion } from '../../services/clinicaService';
import { hoyISO } from '../../utils/formatoClinico';
import { TablaMediciones } from '../molecules/TablaMediciones';

const FORM_VACIO = { fecha: '', peso: '', talla: '', cintura: '', notas: '' };

const numero = (texto) => Number(String(texto).replace(',', '.'));

// Validaciones de ayuda en el navegador (el backend vuelve a validar y responde 400 por campo)
export const validarMedicion = (datos, hoy = hoyISO()) => {
  const errores = {};
  if (!datos.fecha) errores.fecha = 'Ingresa la fecha del control.';
  else if (datos.fecha > hoy) errores.fecha = 'La fecha no puede ser futura.';
  const peso = numero(datos.peso);
  if (datos.peso === '' || Number.isNaN(peso) || peso < 2 || peso > 400) errores.peso = 'Ingresa un peso entre 2 y 400 kg.';
  const talla = numero(datos.talla);
  if (datos.talla === '' || Number.isNaN(talla) || talla < 40 || talla > 250) errores.talla = 'Ingresa una talla entre 40 y 250 cm.';
  if (datos.cintura !== '') {
    const cintura = numero(datos.cintura);
    if (Number.isNaN(cintura) || cintura < 20 || cintura > 250) errores.cintura = 'Ingresa una cintura entre 20 y 250 cm.';
  }
  if (datos.notas.length > 500) errores.notas = 'Hasta 500 caracteres.';
  return errores;
};

/**
 * Historial y registro de mediciones (GET y POST /api/v1/pacientes/{id}/mediciones).
 * El IMC, su clasificación y la variación entre sesiones los calcula el servidor.
 */
export const MedicionesSection = ({ pacienteId, mediciones, onRegistrada }) => {
  const [formulario, setFormulario] = useState({ ...FORM_VACIO, fecha: hoyISO() });
  const [errores, setErrores] = useState({});
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const cambiar = (e) => {
    const { name, value } = e.target;
    setFormulario((prev) => ({ ...prev, [name]: value }));
    setErrores((prev) => ({ ...prev, [name]: undefined }));
  };

  const registrar = async (e) => {
    e.preventDefault();
    setMensaje(null);
    const encontrados = validarMedicion(formulario);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setGuardando(true);
    try {
      const nueva = await registrarMedicion(pacienteId, formulario);
      setMensaje({ tipo: 'success', texto: `Medición registrada: IMC ${nueva.imc} (${nueva.clasificacionImc}).` });
      setFormulario({ ...FORM_VACIO, fecha: hoyISO() });
      onRegistrada();
    } catch (err) {
      setErrores(err.errores || {});
      setMensaje({ tipo: 'danger', texto: err.message });
    } finally {
      setGuardando(false);
    }
  };

  const campo = (name, etiqueta, props = {}) => (
    <div className="col-6 col-md-3">
      <label htmlFor={`medicion-${name}`} className="form-label small mb-1">{etiqueta}</label>
      <input
        id={`medicion-${name}`}
        name={name}
        className={`form-control form-control-sm ${errores[name] ? 'is-invalid' : ''}`}
        value={formulario[name]}
        onChange={cambiar}
        {...props}
      />
      {errores[name] && <div className="invalid-feedback">{errores[name]}</div>}
    </div>
  );

  return (
    <section className="card shadow-sm mb-4">
      <div className="card-body">
        <h2 className="h5">Mediciones</h2>
        <TablaMediciones mediciones={mediciones} />

        <h3 className="h6 mt-4">Registrar medición</h3>
        {mensaje && (
          <div className={`alert alert-${mensaje.tipo} py-2`} role={mensaje.tipo === 'danger' ? 'alert' : 'status'}>
            {mensaje.texto}
          </div>
        )}
        <form onSubmit={registrar} noValidate>
          <div className="row g-2">
            {campo('fecha', 'Fecha', { type: 'date', max: hoyISO() })}
            {campo('peso', 'Peso (kg)', { inputMode: 'decimal', placeholder: '72,5' })}
            {campo('talla', 'Talla (cm)', { inputMode: 'decimal', placeholder: '165' })}
            {campo('cintura', 'Cintura (cm, opcional)', { inputMode: 'decimal', placeholder: '88' })}
            <div className="col-12">
              <label htmlFor="medicion-notas" className="form-label small mb-1">Notas (opcional)</label>
              <input
                id="medicion-notas"
                name="notas"
                className={`form-control form-control-sm ${errores.notas ? 'is-invalid' : ''}`}
                value={formulario.notas}
                onChange={cambiar}
                maxLength={500}
              />
              {errores.notas && <div className="invalid-feedback">{errores.notas}</div>}
            </div>
          </div>
          <button type="submit" className="btn btn-success btn-sm mt-3" disabled={guardando}>
            {guardando ? 'Registrando...' : 'Registrar medición'}
          </button>
          <p className="small text-muted mt-2 mb-0">El IMC lo calcula el sistema: peso / (talla en metros)².</p>
        </form>
      </div>
    </section>
  );
};
