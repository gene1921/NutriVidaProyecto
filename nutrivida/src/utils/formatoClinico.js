// Ayudas de formato para los datos clínicos (fichas, mediciones y planes)

// Fecha de hoy en formato AAAA-MM-DD según la hora local (sirve como máximo en los <input type="date">)
export const hoyISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

// "2026-12-07" -> "07-12-2026"
export const fechaCL = (iso) => (iso ? iso.split('-').reverse().join('-') : '—');

// 72.5 -> "72,5" (sin decimales sobrantes); null -> "—"
export const numeroCL = (valor) =>
  valor === null || valor === undefined
    ? '—'
    : Number(valor).toLocaleString('es-CL', { minimumFractionDigits: 0, maximumFractionDigits: 1 });

// Variación con signo: -2.5 -> "−2,5"; 1 -> "+1"; 0 -> "0"; null -> "—"
export const variacionCL = (valor) => {
  if (valor === null || valor === undefined) return '—';
  const n = Number(valor);
  if (n === 0) return '0';
  return `${n > 0 ? '+' : '−'}${numeroCL(Math.abs(n))}`;
};

// Color de Bootstrap para la clasificación del IMC (OMS)
export const colorImc = (clasificacion) =>
  ({ 'Bajo peso': 'warning', Normal: 'success', Sobrepeso: 'warning', Obesidad: 'danger' }[clasificacion] || 'secondary');
