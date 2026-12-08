import { useCallback, useEffect, useState } from 'react';
import { StatCard } from '../../molecules/StatCard';
import { obtenerReporteAtenciones, periodoPorDefecto } from '../../../services/reportesService';

// Ingresos y servicio más pedido de las citas del período (función pura, fácil de probar)
export const calcularReporte = (citas = []) => {
  const conteoServicios = citas.reduce((acc, c) => {
    const nombre = c.servicio || 'Consulta nutricional';
    acc[nombre] = (acc[nombre] || 0) + 1;
    return acc;
  }, {});
  const [servicioTop = '—'] =
    Object.entries(conteoServicios).sort((a, b) => b[1] - a[1])[0] || [];

  return {
    ingresosConfirmados: citas
      .filter((c) => c.estado === 'Confirmada' || c.estado === 'Atendida')
      .reduce((suma, c) => suma + (Number(c.precio) || 0), 0),
    servicioTop,
  };
};

const porcentaje = (valor) => (valor === null || valor === undefined ? '—' : `${valor.toLocaleString('es-CL')} %`);

// Reportes de atenciones con datos del backend (GET /api/v1/reportes/atenciones) y filtro por fechas.
export const AdminReportes = ({ citas = [], perfil }) => {
  const [filtro, setFiltro] = useState(periodoPorDefecto);
  const [reporte, setReporte] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargar = useCallback((periodo) => {
    setCargando(true);
    setError('');
    obtenerReporteAtenciones(periodo)
      .then(setReporte)
      .catch((err) => {
        setReporte(null);
        setError(err.message);
      })
      .finally(() => setCargando(false));
  }, []);

  useEffect(() => {
    cargar(periodoPorDefecto());
  }, [cargar]);

  const aplicarFiltro = (e) => {
    e.preventDefault();
    if (filtro.desde && filtro.hasta && filtro.hasta < filtro.desde) {
      setError('La fecha "hasta" debe ser igual o posterior a "desde".');
      return;
    }
    cargar(filtro);
  };

  const citasDelPeriodo = reporte
    ? citas.filter((c) => c.fecha >= reporte.desde && c.fecha <= reporte.hasta)
    : [];
  const extra = calcularReporte(citasDelPeriodo);

  return (
    <div className="card shadow-sm p-4">
      <h3 className="fw-bold mb-3">Reportes y Perfil</h3>

      <form className="row g-2 align-items-end mb-4" onSubmit={aplicarFiltro} aria-label="Filtro de período">
        <div className="col-6 col-md-4">
          <label htmlFor="reporte-desde" className="form-label small mb-1">Desde</label>
          <input id="reporte-desde" type="date" className="form-control" value={filtro.desde}
            onChange={(e) => setFiltro({ ...filtro, desde: e.target.value })} />
        </div>
        <div className="col-6 col-md-4">
          <label htmlFor="reporte-hasta" className="form-label small mb-1">Hasta</label>
          <input id="reporte-hasta" type="date" className="form-control" value={filtro.hasta}
            onChange={(e) => setFiltro({ ...filtro, hasta: e.target.value })} />
        </div>
        <div className="col-12 col-md-4">
          <button type="submit" className="btn btn-success w-100" disabled={cargando}>
            {cargando ? 'Cargando…' : 'Ver reporte'}
          </button>
        </div>
      </form>

      {error && <div className="alert alert-danger" role="alert">No se pudo cargar el reporte: {error}</div>}

      {reporte && (
        <>
          <p className="text-muted small">Período del {reporte.desde} al {reporte.hasta}</p>
          <div className="row g-3 mb-4">
            <div className="col-6 col-md-3"><StatCard valor={reporte.totalSolicitudes} etiqueta="Solicitudes del período" color="text-primary" /></div>
            <div className="col-6 col-md-3"><StatCard valor={reporte.atendidas} etiqueta="Atendidas" /></div>
            <div className="col-6 col-md-3"><StatCard valor={reporte.noAsistio} etiqueta="No asistió" color="text-warning" /></div>
            <div className="col-6 col-md-3"><StatCard valor={porcentaje(reporte.tasaInasistencia)} etiqueta="Tasa de inasistencia" color="text-danger" /></div>
          </div>

          <h5 className="fw-bold">Solicitudes por estado</h5>
          <div className="d-flex flex-wrap gap-2 mb-4">
            {Object.entries(reporte.porEstado).map(([estado, total]) => (
              <span key={estado} className="badge bg-light text-dark border">{estado}: {total}</span>
            ))}
          </div>

          <h5 className="fw-bold">Atenciones por mes</h5>
          <div className="table-responsive mb-4">
            <table className="table table-sm align-middle">
              <thead><tr><th>Mes</th><th>Solicitudes</th><th>Atendidas</th><th>No asistió</th></tr></thead>
              <tbody>
                {reporte.porMes.length === 0 && (
                  <tr><td colSpan={4} className="text-muted">Sin solicitudes en el período.</td></tr>
                )}
                {reporte.porMes.map((m) => (
                  <tr key={m.mes}><td>{m.mes}</td><td>{m.solicitudes}</td><td>{m.atendidas}</td><td>{m.noAsistio}</td></tr>
                ))}
              </tbody>
            </table>
          </div>

          <h5 className="fw-bold">Distribución por nutricionista</h5>
          <div className="table-responsive mb-4">
            <table className="table table-sm align-middle">
              <thead><tr><th>Nutricionista</th><th>Solicitudes</th><th>Atendidas</th><th>No asistió</th><th>Inasistencia</th></tr></thead>
              <tbody>
                {reporte.porNutricionista.length === 0 && (
                  <tr><td colSpan={5} className="text-muted">Sin solicitudes en el período.</td></tr>
                )}
                {reporte.porNutricionista.map((n) => (
                  <tr key={n.codigo}>
                    <td>{n.nombre}</td><td>{n.solicitudes}</td><td>{n.atendidas}</td><td>{n.noAsistio}</td>
                    <td>{porcentaje(n.tasaInasistencia)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="list-group mb-4">
            <li className="list-group-item"><strong>Ingresos de citas confirmadas o atendidas:</strong> ${extra.ingresosConfirmados.toLocaleString('es-CL')} CLP</li>
            <li className="list-group-item"><strong>Servicio más solicitado:</strong> {extra.servicioTop}</li>
          </ul>
        </>
      )}

      <div className="border rounded p-3 bg-light">
        <h5>Perfil administrador</h5>
        <p className="mb-1"><strong>Nombre:</strong> {perfil?.nombre || 'Administrador NutriVida'}</p>
        <p className="mb-1"><strong>Correo:</strong> {perfil?.email || '—'}</p>
        <p className="mb-1"><strong>Rol:</strong> {perfil?.rol || 'ADMIN'}</p>
        <p className="mb-0"><strong>Acceso:</strong> Gestión general de la clínica</p>
      </div>
    </div>
  );
};

export default AdminReportes;
