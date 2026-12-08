import { useEffect, useState } from 'react';
import { obtenerUsuarioActual } from '../services/authService';
import { actualizarUsuario } from '../services/usuariosService';
import { actualizarUsuarioSesion } from '../utils/sesion';
import { validarCampo } from '../utils/validaciones';

const NOMBRES_ROL = { ADMIN: 'Administrador', NUTRICIONISTA: 'Nutricionista', PACIENTE: 'Paciente' };
const FORM_VACIO = { nombre: '', email: '', telefono: '', password: '', confirmar: '' };

// Validaciones de ayuda en el navegador (el backend vuelve a validar y responde 400 por campo o 409)
export const validarPerfil = (datos) => {
  const errores = {};
  if (datos.nombre.trim().length < 3) errores.nombre = 'Ingresa tu nombre completo.';
  const errorEmail = validarCampo('email', datos.email);
  if (errorEmail) errores.email = errorEmail;
  const telefono = datos.telefono.replace(/\s/g, '');
  if (telefono && !/^\+?\d{8,15}$/.test(telefono)) errores.telefono = 'Ingresa solo números (8 a 15 dígitos), por ejemplo +56912345678.';
  if (datos.password && (datos.password.length < 8 || datos.password.length > 72)) {
    errores.password = 'La contraseña debe tener entre 8 y 72 caracteres.';
  }
  if (datos.password !== datos.confirmar) errores.confirmar = 'Las contraseñas no coinciden.';
  return errores;
};

/**
 * Perfil del usuario con sesión (ruta /perfil, cualquier rol).
 * - Lee sus datos con GET /api/v1/auth/me.
 * - Guarda con PUT /api/v1/usuarios/{id}: el backend solo permite modificar la cuenta propia (o al ADMIN)
 *   y no deja cambiar el RUT ni el rol desde aquí.
 */
export default function PerfilPage() {
  const [usuario, setUsuario] = useState(null);
  const [formulario, setFormulario] = useState(FORM_VACIO);
  const [errores, setErrores] = useState({});
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState(null); // { tipo: 'success' | 'danger', texto }

  const llenar = (u) => {
    setUsuario(u);
    setFormulario({ ...FORM_VACIO, nombre: u.nombre, email: u.email, telefono: u.telefono || '' });
  };

  useEffect(() => {
    obtenerUsuarioActual()
      .then(llenar)
      .catch((err) => setMensaje({ tipo: 'danger', texto: `No se pudieron cargar tus datos: ${err.message}` }))
      .finally(() => setCargando(false));
  }, []);

  const cambiar = (e) => {
    const { name, value } = e.target;
    setFormulario((prev) => ({ ...prev, [name]: value }));
    setErrores((prev) => ({ ...prev, [name]: undefined }));
  };

  const guardar = async (e) => {
    e.preventDefault();
    setMensaje(null);
    const encontrados = validarPerfil(formulario);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    setGuardando(true);
    try {
      const actualizado = await actualizarUsuario(usuario.id, {
        nombre: formulario.nombre,
        email: formulario.email,
        telefono: formulario.telefono.replace(/\s/g, ''),
        password: formulario.password,
      });
      llenar(actualizado);
      actualizarUsuarioSesion(actualizado); // el menú y las demás páginas usan el nombre nuevo
      setMensaje({
        tipo: 'success',
        texto: formulario.password ? 'Tus datos y tu contraseña se actualizaron.' : 'Tus datos se actualizaron.',
      });
    } catch (err) {
      // 400: errores por campo · 409: el correo ya es de otra cuenta
      setErrores(err.errores || {});
      setMensaje({ tipo: 'danger', texto: err.message });
    } finally {
      setGuardando(false);
    }
  };

  const clase = (campo) => `form-control${errores[campo] ? ' is-invalid' : ''}`;

  return (
    <main className="container my-4 my-md-5" style={{ maxWidth: '720px' }}>
      <h1 className="h2 mb-3">Mi Perfil</h1>

      {mensaje && (
        <div className={`alert alert-${mensaje.tipo}`} role={mensaje.tipo === 'danger' ? 'alert' : 'status'}>
          {mensaje.texto}
        </div>
      )}

      {cargando ? (
        <p className="text-muted" role="status">Cargando tus datos...</p>
      ) : usuario && (
        <div className="card shadow-sm">
          <div className="card-body p-4">
            <dl className="row mb-4">
              <dt className="col-sm-4">RUT</dt>
              <dd className="col-sm-8">{usuario.rut}</dd>
              <dt className="col-sm-4">Tipo de cuenta</dt>
              <dd className="col-sm-8">{NOMBRES_ROL[usuario.rol] || usuario.rol}</dd>
            </dl>

            <form onSubmit={guardar} noValidate>
              <div className="mb-3">
                <label htmlFor="perfil-nombre" className="form-label">Nombre completo</label>
                <input id="perfil-nombre" name="nombre" autoComplete="name" className={clase('nombre')}
                  value={formulario.nombre} onChange={cambiar} required />
                {errores.nombre && <div className="invalid-feedback">{errores.nombre}</div>}
              </div>

              <div className="mb-3">
                <label htmlFor="perfil-email" className="form-label">Correo electrónico</label>
                <input id="perfil-email" name="email" type="email" autoComplete="email" className={clase('email')}
                  value={formulario.email} onChange={cambiar} required />
                {errores.email && <div className="invalid-feedback">{errores.email}</div>}
              </div>

              <div className="mb-4">
                <label htmlFor="perfil-telefono" className="form-label">Teléfono <span className="text-muted">(opcional)</span></label>
                <input id="perfil-telefono" name="telefono" type="tel" autoComplete="tel" placeholder="+56912345678"
                  className={clase('telefono')} value={formulario.telefono} onChange={cambiar} />
                {errores.telefono && <div className="invalid-feedback">{errores.telefono}</div>}
              </div>

              <fieldset className="border rounded p-3 mb-4">
                <legend className="fs-6 fw-semibold px-1 w-auto float-none mb-0">Cambiar contraseña (opcional)</legend>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label htmlFor="perfil-password" className="form-label">Nueva contraseña</label>
                    <input id="perfil-password" name="password" type="password" autoComplete="new-password"
                      className={clase('password')} value={formulario.password} onChange={cambiar} />
                    {errores.password && <div className="invalid-feedback">{errores.password}</div>}
                  </div>
                  <div className="col-md-6">
                    <label htmlFor="perfil-confirmar" className="form-label">Repetir contraseña</label>
                    <input id="perfil-confirmar" name="confirmar" type="password" autoComplete="new-password"
                      className={clase('confirmar')} value={formulario.confirmar} onChange={cambiar} />
                    {errores.confirmar && <div className="invalid-feedback">{errores.confirmar}</div>}
                  </div>
                </div>
              </fieldset>

              <button type="submit" className="btn btn-success" disabled={guardando}>
                {guardando ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
