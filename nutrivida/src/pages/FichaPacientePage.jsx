import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { listarMediciones, verFicha } from '../services/clinicaService';
import { FichaClinicaSection } from '../components/organisms/FichaClinicaSection';
import { MedicionesSection } from '../components/organisms/MedicionesSection';

/**
 * Ficha de un paciente para su nutricionista (ruta /agenda/paciente/:id, solo rol NUTRICIONISTA).
 * Se abre con el botón "Ver ficha" de Mi Agenda. El backend solo entrega los datos si el paciente tiene
 * (o tuvo) una cita con el profesional vinculado a esta cuenta; si no, responde 403 y se muestra el aviso.
 */
export default function FichaPacientePage() {
  const { id } = useParams();
  const { state } = useLocation(); // { nombre } enviado desde Mi Agenda (solo para mostrarlo mientras carga)
  const [ficha, setFicha] = useState(null);
  const [mediciones, setMediciones] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const cargarMediciones = useCallback(
    () => listarMediciones(id).then(setMediciones),
    [id]
  );

  useEffect(() => {
    setCargando(true);
    setError(null);
    Promise.all([verFicha(id), listarMediciones(id)])
      .then(([f, m]) => {
        setFicha(f);
        setMediciones(m);
      })
      .catch((err) => setError(err))
      .finally(() => setCargando(false));
  }, [id]);

  const nombre = ficha?.paciente || state?.nombre || `Paciente #${id}`;

  return (
    <main className="container my-4 my-md-5">
      <Link to="/agenda" className="btn btn-link px-0 mb-2">← Volver a Mi Agenda</Link>
      <h1 className="h2 mb-1">{nombre}</h1>
      {ficha?.rut && <p className="text-muted">RUT {ficha.rut}</p>}

      {cargando && <p className="text-muted" role="status">Cargando ficha...</p>}

      {error && (
        <div className="alert alert-danger" role="alert">
          {error.estado === 403
            ? 'Este paciente no tiene citas en tu agenda: no puedes ver su ficha.'
            : `No se pudo cargar la ficha: ${error.message}`}
        </div>
      )}

      {!cargando && !error && (
        <>
          <FichaClinicaSection pacienteId={id} ficha={ficha} onGuardada={setFicha} />
          <MedicionesSection pacienteId={id} mediciones={mediciones} onRegistrada={cargarMediciones} />
        </>
      )}
    </main>
  );
}
