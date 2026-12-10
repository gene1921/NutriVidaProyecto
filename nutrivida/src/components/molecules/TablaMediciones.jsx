import { colorImc, fechaCL, numeroCL, variacionCL } from '../../utils/formatoClinico';

/**
 * Historial de mediciones (molécula reutilizada en la ficha del nutricionista y en Mi Progreso).
 * Recibe la lista tal como la entrega GET /api/v1/pacientes/{id}/mediciones (de la más antigua a la más
 * reciente) y la muestra de la más reciente a la más antigua, con la variación respecto de la sesión anterior.
 */
export const TablaMediciones = ({ mediciones }) => {
  if (!mediciones.length) {
    return <p className="text-muted mb-0">Todavía no hay mediciones registradas.</p>;
  }
  const recientes = [...mediciones].reverse();
  return (
    <div className="table-responsive">
      <table className="table table-sm table-striped align-middle mb-0">
        <thead>
          <tr>
            <th>Fecha</th>
            <th>Peso (kg)</th>
            <th className="d-none d-sm-table-cell">Talla (cm)</th>
            <th className="d-none d-md-table-cell">Cintura (cm)</th>
            <th>IMC</th>
            <th>Variación peso</th>
            <th className="d-none d-lg-table-cell">Notas</th>
          </tr>
        </thead>
        <tbody>
          {recientes.map((m) => (
            <tr key={m.id}>
              <td className="text-nowrap">{fechaCL(m.fecha)}</td>
              <td>{numeroCL(m.peso)}</td>
              <td className="d-none d-sm-table-cell">{numeroCL(m.talla)}</td>
              <td className="d-none d-md-table-cell">
                {numeroCL(m.cintura)}
                {m.variacionCintura !== null && m.variacionCintura !== undefined && (
                  <span className="small text-muted"> ({variacionCL(m.variacionCintura)})</span>
                )}
              </td>
              <td>
                {numeroCL(m.imc)}{' '}
                <span className={`badge text-bg-${colorImc(m.clasificacionImc)}`}>{m.clasificacionImc}</span>
              </td>
              <td>{variacionCL(m.variacionPeso)}</td>
              <td className="d-none d-lg-table-cell small">{m.notas || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
