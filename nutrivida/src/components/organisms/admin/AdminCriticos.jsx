import { useEffect, useState } from 'react';
import { obtenerItemsCriticos } from '../../../services/reportesService';

// "Ítems críticos" en NutriVida = nutricionistas con poca disponibilidad real.
// El backend (GET /api/v1/reportes/criticos) cuenta los bloques de 30 minutos que cada profesional
// ofrece en los próximos días y resta los que ya están tomados por citas activas.
export const OPCIONES_DIAS = [7, 14, 30];

export const AdminCriticos = () => {
  const [dias, setDias] = useState(14);
  const [reporte, setReporte] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let vigente = true;
    setCargando(true);
    setError('');
    obtenerItemsCriticos(dias)
      .then((datos) => vigente && setReporte(datos))
      .catch((err) => vigente && setError(err.message))
      .finally(() => vigente && setCargando(false));
    return () => {
      vigente = false;
    };
  }, [dias]);

  const criticos = reporte?.items.filter((i) => i.critico) ?? [];

  return (
    <div className="card shadow-sm p-4">
      <div className="d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
        <div>
          <h3 className="fw-bold mb-1">Ítems críticos</h3>
          <p className="text-muted mb-0">
            Disponibilidad real de cada nutricionista: bloques de 30 minutos libres en los próximos días.
          </p>
        </div>
        <div>
          <label htmlFor="criticos-dias" className="form-label small mb-1">Revisar</label>
          <select id="criticos-dias" className="form-select" value={dias} onChange={(e) => setDias(Number(e.target.value))}>
            {OPCIONES_DIAS.map((d) => <option key={d} value={d}>Próximos {d} días</option>)}
          </select>
        </div>
      </div>

      {cargando && <p className="text-muted" role="status">Cargando disponibilidad…</p>}
      {error && <div className="alert alert-danger" role="alert">No se pudo cargar la disponibilidad: {error}</div>}

      {reporte && !cargando && (
        <>
          <p className="small">
            {criticos.length === 0
              ? 'Ningún nutricionista está en situación crítica en el período.'
              : `${criticos.length} nutricionista(s) en situación crítica`}
            {' '}· crítico = {reporte.umbralBloquesLibres} bloques libres o menos, u ocupación de {reporte.umbralOcupacion} % o más
            {' '}({reporte.desde} al {reporte.hasta}).
          </p>
          <div className="list-group">
            {reporte.items.map((item) => (
              <div key={item.codigo} className={`list-group-item ${item.critico ? 'border-danger' : ''}`}>
                <div className="d-flex flex-wrap justify-content-between gap-2">
                  <div>
                    <strong>{item.nombre}</strong>
                    <div className="small">{item.dias} · {item.horario} ({item.horasJornada} h)</div>
                    {item.critico && <small className="text-danger">{item.motivo}</small>}
                  </div>
                  <div className="text-end">
                    <span className={`badge ${item.critico ? 'bg-danger' : 'bg-success'}`}>
                      {item.bloquesDisponibles} de {item.bloquesOfertados} bloques libres
                    </span>
                    <div className="small text-muted">{item.bloquesOcupados} ocupados · {item.ocupacion} %</div>
                  </div>
                </div>
                <div className="progress mt-2" style={{ height: 6 }} aria-label={`Ocupación de ${item.nombre}`}>
                  <div
                    className={`progress-bar ${item.critico ? 'bg-danger' : 'bg-success'}`}
                    style={{ width: `${Math.min(item.ocupacion, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default AdminCriticos;
