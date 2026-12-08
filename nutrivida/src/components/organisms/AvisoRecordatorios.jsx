import { useEffect, useState } from 'react';
import { listarRecordatorios } from '../../services/citasService';
import { obtenerSesion } from '../../utils/sesion';

// "hoy", "mañana" o la fecha escrita ("lunes 14 de diciembre")
export const describirDia = (fecha, hoy = new Date()) => {
  const dia = new Date(`${fecha}T00:00`);
  const base = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  const diferencia = Math.round((dia - base) / 86400000);
  if (diferencia === 0) return 'hoy';
  if (diferencia === 1) return 'mañana';
  return dia.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });
};

// Texto del aviso según quién lo lee: el paciente ve con quién se atiende; el nutricionista, a quién atiende
export const textoRecordatorio = (cita, rol, hoy) => {
  const cuando = `${describirDia(cita.fecha, hoy)} a las ${cita.hora} hrs`;
  if (rol === 'PACIENTE') {
    return `Tienes una cita ${cuando} con ${cita.nutricionista} (${cita.servicio}).`;
  }
  if (rol === 'NUTRICIONISTA') {
    return `Atiendes a ${cita.nombre} ${cuando} (${cita.servicio}).`;
  }
  return `${cita.nombre} tiene una cita ${cuando} con ${cita.nutricionista}.`;
};

/**
 * Aviso de las próximas citas con recordatorio.
 * El backend genera el recordatorio automáticamente 24 horas antes de cada cita (tarea programada)
 * y aquí se muestra al iniciar sesión. Si no hay sesión, no hay recordatorios o la consulta falla, no muestra nada.
 */
export const AvisoRecordatorios = ({ className = '' }) => {
  const sesion = obtenerSesion();
  const [citas, setCitas] = useState([]);
  const [cerrado, setCerrado] = useState(false);

  useEffect(() => {
    if (!sesion) return undefined;
    let vigente = true;
    listarRecordatorios()
      .then((lista) => vigente && setCitas(lista))
      .catch(() => vigente && setCitas([])); // el aviso es secundario: si falla, la página sigue igual
    return () => {
      vigente = false;
    };
  }, [sesion?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!sesion || cerrado || citas.length === 0) return null;

  return (
    <div className={`alert alert-info d-flex align-items-start gap-2 ${className}`} role="status">
      <span aria-hidden="true">🔔</span>
      <div className="flex-grow-1">
        <strong>Recordatorio{citas.length > 1 ? 's' : ''} de cita</strong>
        <ul className="mb-0 ps-3">
          {citas.map((cita) => (
            <li key={cita.id}>{textoRecordatorio(cita, sesion.rol)}</li>
          ))}
        </ul>
      </div>
      <button type="button" className="btn-close" aria-label="Cerrar recordatorio" onClick={() => setCerrado(true)} />
    </div>
  );
};

export default AvisoRecordatorios;
