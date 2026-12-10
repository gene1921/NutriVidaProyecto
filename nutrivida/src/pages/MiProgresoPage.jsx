import { useEffect, useState } from 'react';
import { listarMediciones, listarPlanes, verFicha } from '../services/clinicaService';
import { obtenerSesion } from '../utils/sesion';
import { colorImc, fechaCL, numeroCL, variacionCL } from '../utils/formatoClinico';
import { TablaMediciones } from '../components/molecules/TablaMediciones';
import { PlanVigenteCard } from '../components/molecules/PlanVigenteCard';
import { GraficoPeso } from '../components/molecules/GraficoPeso';

// Resumen del progreso: primera y última medición y la variación total entre ambas
export const resumirProgreso = (mediciones) => {
  if (mediciones.length === 0) return null;
  const primera = mediciones[0];
  const ultima = mediciones[mediciones.length - 1];
  return {
    primera,
    ultima,
    variacionPeso: Math.round((Number(ultima.peso) - Number(primera.peso)) * 10) / 10,
    variacionImc: Math.round((Number(ultima.imc) - Number(primera.imc)) * 10) / 10,
  };
};

/**
 * Progreso del paciente (ruta /mi-progreso, solo rol PACIENTE).
 * Lee sus propios datos clínicos: GET /api/v1/pacientes/{id}/ficha, /mediciones y /planes.
 * El backend solo entrega los datos del dueño de la sesión (o a su nutricionista); otro id responde 403.
 */
export default function MiProgresoPage() {
  const sesion = obtenerSesion();
  const [ficha, setFicha] = useState(null);
  const [mediciones, setMediciones] = useState([]);
  const [planes, setPlanes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!sesion?.id) return;
    Promise.all([verFicha(sesion.id), listarMediciones(sesion.id), listarPlanes(sesion.id)])
      .then(([f, m, p]) => {
        setFicha(f);
        setMediciones(m);
        setPlanes(p);
      })
      .catch((err) => setError(err.message))
      .finally(() => setCargando(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sesion?.id]);

  const resumen = resumirProgreso(mediciones);
  const vigente = planes.find((p) => p.vigente);

  return (
    <main className="container my-4 my-md-5">
      <h1 className="h2 mb-1">Mi Progreso</h1>
      <p className="text-muted">Tus mediciones y el plan alimenticio que te entregó tu nutricionista.</p>

      {cargando && <p className="text-muted" role="status">Cargando tu progreso...</p>}
      {error && (
        <div className="alert alert-danger" role="alert">
          No se pudo cargar tu progreso: {error}
        </div>
      )}

      {!cargando && !error && (
        <>
          {ficha?.objetivo && (
            <div className="alert alert-success" role="status">
              <strong>Tu objetivo:</strong> {ficha.objetivo}
            </div>
          )}

          {resumen ? (
            <div className="row g-3 mb-4">
              <div className="col-6 col-lg-3">
                <div className="card h-100 text-center shadow-sm">
                  <div className="card-body">
                    <div className="small text-muted">Peso actual</div>
                    <div className="fs-3 fw-bold">{numeroCL(resumen.ultima.peso)} kg</div>
                    <div className="small text-muted">{fechaCL(resumen.ultima.fecha)}</div>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="card h-100 text-center shadow-sm">
                  <div className="card-body">
                    <div className="small text-muted">Variación desde el inicio</div>
                    <div className="fs-3 fw-bold">{variacionCL(resumen.variacionPeso)} kg</div>
                    <div className="small text-muted">Desde el {fechaCL(resumen.primera.fecha)}</div>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="card h-100 text-center shadow-sm">
                  <div className="card-body">
                    <div className="small text-muted">IMC actual</div>
                    <div className="fs-3 fw-bold">{numeroCL(resumen.ultima.imc)}</div>
                    <span className={`badge text-bg-${colorImc(resumen.ultima.clasificacionImc)}`}>
                      {resumen.ultima.clasificacionImc}
                    </span>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="card h-100 text-center shadow-sm">
                  <div className="card-body">
                    <div className="small text-muted">Última sesión</div>
                    <div className="fs-3 fw-bold">{variacionCL(resumen.ultima.variacionPeso)} kg</div>
                    <div className="small text-muted">respecto del control anterior</div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="alert alert-info" role="status">
              Todavía no tienes mediciones. Aparecerán aquí después de tu primer control con tu nutricionista.
            </div>
          )}

          {mediciones.length > 1 && (
            <section className="card shadow-sm mb-4">
              <div className="card-body">
                <h2 className="h5">Evolución del peso</h2>
                <GraficoPeso mediciones={mediciones} />
              </div>
            </section>
          )}

          <section className="card shadow-sm mb-4">
            <div className="card-body">
              <h2 className="h5">Plan alimenticio</h2>
              <PlanVigenteCard plan={vigente} />
            </div>
          </section>

          <section className="card shadow-sm mb-4">
            <div className="card-body">
              <h2 className="h5">Historial de mediciones</h2>
              <TablaMediciones mediciones={mediciones} />
            </div>
          </section>
        </>
      )}
    </main>
  );
}
