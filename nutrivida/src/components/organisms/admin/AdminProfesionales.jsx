import { useState } from 'react';

// Vincula cada profesional de la clínica con la cuenta de usuario (rol NUTRICIONISTA) con la que entra a su agenda.
// - nutricionistas: GET /api/v1/nutricionistas (cada uno trae usuarioId, o null si no tiene cuenta).
// - usuarios: GET /api/v1/usuarios (aquí solo se ofrecen los NUTRICIONISTA activos).
// - onVincular(id, usuarioId) devuelve una promesa: si el backend responde 400 o 409 falla con el mensaje.
export const AdminProfesionales = ({ nutricionistas = [], usuarios = [], onVincular }) => {
  const [elegidos, setElegidos] = useState({}); // { idProfesional: 'idUsuario' | '' } mientras se edita
  const [guardandoId, setGuardandoId] = useState(null);
  const [mensaje, setMensaje] = useState(null); // { tipo: 'success' | 'danger', texto }

  const cuentas = usuarios.filter((u) => u.rol === 'NUTRICIONISTA' && u.activo);
  const nombreDe = (usuarioId) => usuarios.find((u) => u.id === usuarioId);

  // Valor del select: lo que eligió el admin o, si no ha tocado la fila, la cuenta vinculada
  const valorDe = (n) => (n.id in elegidos ? elegidos[n.id] : String(n.usuarioId ?? ''));

  // Una cuenta ya vinculada a otro profesional no se ofrece (el backend también lo impide con 409)
  const disponiblesPara = (n) =>
    cuentas.filter((u) => !nutricionistas.some((otro) => otro.id !== n.id && otro.usuarioId === u.id));

  const guardar = async (n) => {
    const valor = valorDe(n);
    setGuardandoId(n.id);
    setMensaje(null);
    try {
      await onVincular(n.id, valor === '' ? null : Number(valor));
      const cuenta = nombreDe(Number(valor));
      setMensaje({
        tipo: 'success',
        texto: cuenta ? `${n.nombre} quedó vinculado a la cuenta de ${cuenta.nombre}.` : `${n.nombre} quedó sin cuenta vinculada.`,
      });
      setElegidos((prev) => {
        const resto = { ...prev };
        delete resto[n.id];
        return resto;
      });
    } catch (err) {
      setMensaje({ tipo: 'danger', texto: `No se pudo vincular a ${n.nombre}: ${err.message}` });
    } finally {
      setGuardandoId(null);
    }
  };

  return (
    <div className="card shadow-sm p-4">
      <h3 className="fw-bold mb-1">Profesionales y cuentas</h3>
      <p className="text-muted small mb-3">
        Cada nutricionista entra a <strong>Mi Agenda</strong> con su cuenta y solo ve sus propias citas.
        Primero crea la cuenta con rol NUTRICIONISTA en <em>CRUD de Usuarios</em> y luego vincúlala aquí.
      </p>

      {mensaje && (
        <div className={`alert alert-${mensaje.tipo} py-2`} role={mensaje.tipo === 'danger' ? 'alert' : 'status'}>
          {mensaje.texto}
        </div>
      )}

      {cuentas.length === 0 && (
        <div className="alert alert-warning py-2" role="status">
          Todavía no hay cuentas activas con rol NUTRICIONISTA.
        </div>
      )}

      <div className="table-responsive">
        <table className="table table-striped align-middle">
          <thead>
            <tr>
              <th>Profesional</th>
              <th className="d-none d-md-table-cell">Atención</th>
              <th>Cuenta vinculada</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {nutricionistas.map((n) => {
              const cambiado = valorDe(n) !== String(n.usuarioId ?? '');
              return (
                <tr key={n.id ?? n.codigo}>
                  <td>
                    {n.nombre}
                    <div className="small text-muted">{n.codigo}</div>
                  </td>
                  <td className="d-none d-md-table-cell small">{n.dias} · {n.horario}</td>
                  <td>
                    <select
                      aria-label={`Cuenta de ${n.nombre}`}
                      className="form-select form-select-sm"
                      value={valorDe(n)}
                      onChange={(e) => setElegidos((prev) => ({ ...prev, [n.id]: e.target.value }))}
                      disabled={!n.id}
                    >
                      <option value="">— Sin cuenta —</option>
                      {disponiblesPara(n).map((u) => (
                        <option key={u.id} value={u.id}>{u.nombre} ({u.email})</option>
                      ))}
                    </select>
                  </td>
                  <td className="text-nowrap">
                    <button
                      type="button"
                      className="btn btn-sm btn-primary"
                      disabled={!cambiado || guardandoId === n.id}
                      onClick={() => guardar(n)}
                    >
                      {guardandoId === n.id ? 'Guardando...' : 'Guardar'}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminProfesionales;
