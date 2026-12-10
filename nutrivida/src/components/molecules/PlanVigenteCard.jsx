import { fechaCL } from '../../utils/formatoClinico';

/**
 * Plan alimenticio vigente (molécula reutilizada en la ficha del nutricionista y en Mi Progreso).
 * Las indicaciones se muestran respetando los saltos de línea que escribió el nutricionista.
 */
export const PlanVigenteCard = ({ plan }) => {
  if (!plan) {
    return <p className="text-muted mb-0">Todavía no hay un plan alimenticio registrado.</p>;
  }
  return (
    <div className="border border-success rounded p-3 bg-light">
      <div className="d-flex flex-wrap justify-content-between gap-2 mb-2">
        <span className="badge text-bg-success">Plan vigente</span>
        <span className="small text-muted">
          Desde el {fechaCL(plan.fecha)}{plan.registradoPor ? ` · ${plan.registradoPor}` : ''}
        </span>
      </div>
      <p className="mb-0" style={{ whiteSpace: 'pre-line' }}>{plan.indicaciones}</p>
    </div>
  );
};
