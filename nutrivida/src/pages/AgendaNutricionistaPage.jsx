import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCitas } from '../context/CitasContext';
import { useServicios } from '../context/ServiciosContext';
import { obtenerSesion } from '../utils/sesion';
import { EstadoBadge } from '../components/atoms/EstadoBadge';
import { AvisoRecordatorios } from '../components/organisms/AvisoRecordatorios';

// Estados de una cita que todavía está por atender
const VIGENTES = ['Pendiente', 'Confirmada', 'Reprogramada'];

// Fecha y hora de la cita como Date local ("2026-12-08" + "10:30")
const inicioDe = (cita) => new Date(`${cita.fecha}T${cita.hora || '00:00'}`);

// Separa la agenda en tres pestañas según la hora actual
export const clasificarAgenda = (citas, ahora = new Date()) => {
  const ordenadas = [...citas].sort((a, b) => inicioDe(a) - inicioDe(b));
  return {
    proximas: ordenadas.filter((c) => VIGENTES.includes(c.estado) && inicioDe(c) > ahora),
    porRegistrar: ordenadas.filter((c) => VIGENTES.includes(c.estado) && inicioDe(c) <= ahora),
    historial: ordenadas.filter((c) => !VIGENTES.includes(c.estado)).reverse(),
  };
};

const PESTANAS = [
  { id: 'proximas', texto: 'Próximas' },
  { id: 'porRegistrar', texto: 'Por registrar asistencia' },
  { id: 'historial', texto: 'Historial' },
];

/**
 * Agenda del nutricionista (ruta /agenda, solo rol NUTRICIONISTA).
 * El backend (GET /api/v1/citas) entrega solo las citas del profesional vinculado a su cuenta,
 * y en PATCH /api/v1/citas/{id}/estado vuelve a comprobar que la cita sea de su agenda (403 si no).
 */
export default function AgendaNutricionistaPage() {
  const { citas, cargando, error, recargar, cambiarEstadoCita } = useCitas();
  const { nutricionistas } = useServicios();
  const sesion = obtenerSesion();

  const [pestana, setPestana] = useState('proximas');
  const [mensaje, setMensaje] = useState(null); // { tipo: 'success' | 'danger', texto }
  const [enviandoId, setEnviandoId] = useState(null);

  useEffect(() => {
    recargar();
  }, [recargar]);

  // Profesional vinculado a esta cuenta (lo asigna el ADMIN)
  const profesional = nutricionistas.find((n) => n.usuarioId && n.usuarioId === sesion?.id);
  const grupos = useMemo(() => clasificarAgenda(citas), [citas]);
  const lista = grupos[pestana];

  // PATCH /citas/{id}/estado. El backend responde 409 si la asistencia se registra antes de la hora.
  const cambiar = async (cita, estado) => {
    setEnviandoId(cita.id);
    setMensaje(null);
    try {
      await cambiarEstadoCita(cita.id, estado);
      setMensaje({ tipo: 'success', texto: `La cita #${cita.id} de ${cita.nombre} quedó como "${estado}".` });
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: `No se pudo actualizar la cita #${cita.id}: ${err.message}` });
    } finally {
      setEnviandoId(null);
    }
  };

  // Ficha clínica del paciente (ficha, mediciones y plan), disponible en todas las pestañas
  const verFicha = (cita) => (
    <Link
      to={`/agenda/paciente/${cita.pacienteId}`}
      state={{ nombre: cita.nombre }}
      className="btn btn-sm btn-outline-success"
    >
      Ver ficha
    </Link>
  );

  const botones = (cita) => {
    const ocupado = enviandoId === cita.id;
    if (pestana === 'proximas') {
      return (
        <>
          {cita.estado !== 'Confirmada' && (
            <button type="button" className="btn btn-sm btn-success" disabled={ocupado} onClick={() => cambiar(cita, 'Confirmada')}>
              Confirmar
            </button>
          )}
          <button type="button" className="btn btn-sm btn-outline-danger" disabled={ocupado} onClick={() => cambiar(cita, 'Rechazada')}>
            Rechazar
          </button>
        </>
      );
    }
    if (pestana === 'porRegistrar') {
      return (
        <>
          <button type="button" className="btn btn-sm btn-primary" disabled={ocupado} onClick={() => cambiar(cita, 'Atendida')}>
            Atendida
          </button>
          <button type="button" className="btn btn-sm btn-outline-dark" disabled={ocupado} onClick={() => cambiar(cita, 'No asistió')}>
            No asistió
          </button>
        </>
      );
    }
    return null;
  };

  return (
    <main className="container my-4 my-md-5">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div>
          <h1 className="h2 mb-1">Mi Agenda</h1>
          <p className="text-muted mb-0">
            {profesional
              ? `${profesional.nombre} · ${profesional.dias} · ${profesional.horario}`
              : sesion?.nombre}
          </p>
        </div>
        <button type="button" className="btn btn-outline-secondary btn-sm" onClick={recargar} disabled={cargando}>
          {cargando ? 'Actualizando...' : 'Actualizar'}
        </button>
      </div>

      <AvisoRecordatorios />

      {!profesional && !cargando && (
        <div className="alert alert-warning" role="alert">
          Tu cuenta todavía no está vinculada a un profesional de la clínica. Pide al administrador que la
          vincule para ver tu agenda.
        </div>
      )}

      {mensaje && (
        <div className={`alert alert-${mensaje.tipo}`} role={mensaje.tipo === 'danger' ? 'alert' : 'status'}>
          {mensaje.texto}
        </div>
      )}
      {error && (
        <div className="alert alert-danger" role="alert">
          No se pudo cargar la agenda: {error}
        </div>
      )}

      <ul className="nav nav-tabs mb-3">
        {PESTANAS.map((p) => (
          <li key={p.id} className="nav-item">
            <button
              type="button"
              className={`nav-link ${pestana === p.id ? 'active' : ''}`}
              aria-current={pestana === p.id ? 'page' : undefined}
              onClick={() => setPestana(p.id)}
            >
              {p.texto} <span className="badge bg-secondary">{grupos[p.id].length}</span>
            </button>
          </li>
        ))}
      </ul>

      {cargando && citas.length === 0 ? (
        <p className="text-muted" role="status">Cargando agenda...</p>
      ) : lista.length === 0 ? (
        <p className="text-muted">No hay citas en esta sección.</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-striped align-middle">
            <thead>
              <tr>
                <th>Fecha y hora</th>
                <th>Paciente</th>
                <th className="d-none d-md-table-cell">Servicio</th>
                <th className="d-none d-lg-table-cell">Motivo</th>
                <th className="d-none d-md-table-cell">Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((cita) => (
                <tr key={cita.id}>
                  <td>
                    <span className="text-nowrap">{cita.fecha}</span> <span className="text-nowrap">{cita.hora}</span>
                    {/* En celular el estado va bajo la fecha para que quepan los botones */}
                    <div className="d-md-none mt-1"><EstadoBadge estado={cita.estado} /></div>
                  </td>
                  <td>
                    {cita.nombre}
                    <div className="small text-muted">{cita.telefono || cita.email}</div>
                  </td>
                  <td className="d-none d-md-table-cell">{cita.servicio}</td>
                  <td className="d-none d-lg-table-cell">{cita.motivo || '—'}</td>
                  <td className="d-none d-md-table-cell"><EstadoBadge estado={cita.estado} /></td>
                  <td>
                    <div className="d-flex flex-wrap gap-1">
                      {botones(cita)}
                      {verFicha(cita)}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pestana === 'porRegistrar' && lista.length > 0 && (
        <p className="small text-muted">La asistencia se registra después de la hora de la cita.</p>
      )}
    </main>
  );
}
