import { fechaCL, numeroCL } from '../../utils/formatoClinico';

const ANCHO = 600;
const ALTO = 220;
const MARGEN = { arriba: 16, derecha: 16, abajo: 32, izquierda: 44 };

/**
 * Gráfico de línea del peso en el tiempo (SVG, sin librerías). Recibe las mediciones de la más
 * antigua a la más reciente. Con una sola medición muestra solo ese punto.
 */
export const GraficoPeso = ({ mediciones }) => {
  if (mediciones.length === 0) return null;

  const pesos = mediciones.map((m) => Number(m.peso));
  let min = Math.min(...pesos);
  let max = Math.max(...pesos);
  if (max - min < 2) {
    // Margen mínimo para que una línea casi plana no se vea exagerada
    min -= 1;
    max += 1;
  }
  const anchoUtil = ANCHO - MARGEN.izquierda - MARGEN.derecha;
  const altoUtil = ALTO - MARGEN.arriba - MARGEN.abajo;
  const x = (i) => MARGEN.izquierda + (mediciones.length === 1 ? anchoUtil / 2 : (i * anchoUtil) / (mediciones.length - 1));
  const y = (peso) => MARGEN.arriba + ((max - peso) * altoUtil) / (max - min);
  const puntos = mediciones.map((m, i) => `${x(i)},${y(Number(m.peso))}`).join(' ');

  return (
    <svg
      viewBox={`0 0 ${ANCHO} ${ALTO}`}
      className="w-100"
      role="img"
      aria-label={`Peso de ${numeroCL(pesos[0])} kg a ${numeroCL(pesos[pesos.length - 1])} kg en ${mediciones.length} mediciones`}
    >
      {/* Eje Y: peso máximo y mínimo */}
      <text x={MARGEN.izquierda - 6} y={MARGEN.arriba + 4} textAnchor="end" fontSize="12" fill="#6c757d">{numeroCL(max)}</text>
      <text x={MARGEN.izquierda - 6} y={ALTO - MARGEN.abajo} textAnchor="end" fontSize="12" fill="#6c757d">{numeroCL(min)}</text>
      <line x1={MARGEN.izquierda} y1={ALTO - MARGEN.abajo} x2={ANCHO - MARGEN.derecha} y2={ALTO - MARGEN.abajo} stroke="#dee2e6" />

      <polyline points={puntos} fill="none" stroke="#198754" strokeWidth="3" strokeLinejoin="round" />
      {mediciones.map((m, i) => (
        <g key={m.id}>
          <circle cx={x(i)} cy={y(Number(m.peso))} r="5" fill="#198754">
            <title>{`${fechaCL(m.fecha)}: ${numeroCL(m.peso)} kg`}</title>
          </circle>
          {/* Fechas de la primera y la última medición */}
          {(i === 0 || i === mediciones.length - 1) && (
            <text x={x(i)} y={ALTO - 10} textAnchor={i === 0 && mediciones.length > 1 ? 'start' : 'end'} fontSize="12" fill="#6c757d">
              {fechaCL(m.fecha)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
};
