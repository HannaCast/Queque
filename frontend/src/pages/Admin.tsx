import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import * as api from '../api'
import { useAvisos } from '../components/Avisos'
import { Icono } from '../components/Icono'
import { useAuth } from '../context/AuthContext'
import type { Rol, UsuarioAdmin } from '../types'
import { mensajeAmigable } from '../utils/errores'

/** Alta manual: solo admin y coordinador. Consulta llega por la intranet. */
const ROLES_MANUALES: Rol[] = ['admin', 'coordinador']

const vacio = {
  correo: '',
  nombre: '',
  contrasena: '',
  rol: 'coordinador' as Rol,
}

export function Admin() {
  const { esAdmin, usuario } = useAuth()
  const avisar = useAvisos()
  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [nuevo, setNuevo] = useState(vacio)
  const [editando, setEditando] = useState<UsuarioAdmin | null>(null)
  const [nuevaClave, setNuevaClave] = useState('')
  const [guardando, setGuardando] = useState(false)

  const cargar = useCallback(async () => {
    setCargando(true)
    setError(null)
    try {
      setUsuarios(await api.listarUsuariosAdmin())
    } catch (e) {
      setError(mensajeAmigable(e, 'No se pudo cargar el catálogo de usuarios.'))
    } finally {
      setCargando(false)
    }
  }, [])

  useEffect(() => {
    if (esAdmin) void cargar()
  }, [esAdmin, cargar])

  if (!esAdmin) {
    return <Navigate to="/" replace />
  }

  async function onCrear(event: FormEvent) {
    event.preventDefault()
    setGuardando(true)
    try {
      await api.crearUsuarioAdmin(nuevo)
      avisar('Usuario creado', 'exito')
      setNuevo(vacio)
      await cargar()
    } catch (e) {
      avisar(mensajeAmigable(e, 'No se pudo crear el usuario.'), 'error')
    } finally {
      setGuardando(false)
    }
  }

  async function onGuardarEdicion(event: FormEvent) {
    event.preventDefault()
    if (!editando) return
    setGuardando(true)
    try {
      const datos: { nombre: string; rol: Rol; activo: boolean; contrasena?: string } = {
        nombre: editando.nombre,
        rol: editando.rol,
        activo: editando.activo,
      }
      if (nuevaClave.trim()) datos.contrasena = nuevaClave.trim()
      await api.actualizarUsuarioAdmin(editando.id, datos)
      avisar('Usuario actualizado', 'exito')
      setEditando(null)
      setNuevaClave('')
      await cargar()
    } catch (e) {
      avisar(mensajeAmigable(e, 'No se pudo actualizar el usuario.'), 'error')
    } finally {
      setGuardando(false)
    }
  }

  async function alternarActivo(u: UsuarioAdmin) {
    if (u.id === usuario?.id && u.activo) {
      avisar('No puedes desactivar tu propia cuenta.', 'error')
      return
    }
    try {
      await api.actualizarUsuarioAdmin(u.id, { activo: !u.activo })
      avisar(u.activo ? 'Usuario desactivado' : 'Usuario activado', 'exito')
      await cargar()
    } catch (e) {
      avisar(mensajeAmigable(e, 'No se pudo cambiar el estado.'), 'error')
    }
  }

  return (
    <section className="page">
      <div className="page-header">
        <div>
          <p className="section-label">SuperAdmin</p>
          <h1>Usuarios</h1>
        </div>
        <button className="btn btn-secondary" type="button" onClick={() => void cargar()}>
          <Icono nombre="actualizar" />
          Actualizar
        </button>
      </div>

      {error ? <p className="saltado">{error}</p> : null}

      <div className="stack">
        <div className="list">
          {cargando ? (
            <div className="empty panel">Cargando usuarios…</div>
          ) : usuarios.length === 0 ? (
            <div className="empty panel">Todavía no hay usuarios.</div>
          ) : (
            usuarios.map((u) => (
              <div className="row" key={u.id}>
                <div className="row-main">
                  <h3>{u.nombre}</h3>
                  <p>
                    {u.correo} · {u.rol}
                    {!u.activo ? ' · desactivado' : ''}
                  </p>
                </div>
                <div className="actions">
                  <span className={`chip ${u.activo ? 'chip-confirmado' : 'chip-error'}`}>
                    {u.activo ? 'Activo' : 'Inactivo'}
                  </span>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => {
                      setEditando(u)
                      setNuevaClave('')
                    }}
                  >
                    Editar
                  </button>
                  <button
                    className="btn btn-secondary"
                    type="button"
                    onClick={() => void alternarActivo(u)}
                    disabled={u.id === usuario?.id && u.activo}
                  >
                    {u.activo ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        {editando ? (
          <form className="panel stack" onSubmit={onGuardarEdicion}>
            <h2>Editar a {editando.correo}</h2>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="edit-nombre">Nombre</label>
                <input
                  id="edit-nombre"
                  value={editando.nombre}
                  onChange={(e) => setEditando({ ...editando, nombre: e.target.value })}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="edit-rol">Rol</label>
                <select
                  id="edit-rol"
                  value={editando.rol === 'consulta' ? 'coordinador' : editando.rol}
                  onChange={(e) =>
                    setEditando({ ...editando, rol: e.target.value as Rol })
                  }
                >
                  {ROLES_MANUALES.map((rol) => (
                    <option key={rol} value={rol}>
                      {rol}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="edit-clave">Nueva contraseña (opcional)</label>
              <input
                id="edit-clave"
                type="password"
                value={nuevaClave}
                onChange={(e) => setNuevaClave(e.target.value)}
                minLength={8}
                placeholder="Déjala vacía para no cambiarla"
              />
            </div>
            <label className="hint">
              <input
                type="checkbox"
                checked={editando.activo}
                onChange={(e) => setEditando({ ...editando, activo: e.target.checked })}
                disabled={editando.id === usuario?.id}
              />{' '}
              Cuenta activa
            </label>
            <div className="form-actions">
              <button className="btn" type="submit" disabled={guardando}>
                Guardar
              </button>
              <button
                className="btn btn-secondary"
                type="button"
                onClick={() => setEditando(null)}
              >
                Cancelar
              </button>
            </div>
          </form>
        ) : null}

        <form className="panel stack" onSubmit={onCrear}>
          <h2>Alta de usuario</h2>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="nuevo-nombre">Nombre</label>
              <input
                id="nuevo-nombre"
                value={nuevo.nombre}
                onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="nuevo-correo">Correo</label>
              <input
                id="nuevo-correo"
                type="email"
                value={nuevo.correo}
                onChange={(e) => setNuevo({ ...nuevo, correo: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="nuevo-clave">Contraseña</label>
              <input
                id="nuevo-clave"
                type="password"
                value={nuevo.contrasena}
                onChange={(e) => setNuevo({ ...nuevo, contrasena: e.target.value })}
                minLength={8}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="nuevo-rol">Rol</label>
              <select
                id="nuevo-rol"
                value={nuevo.rol}
                onChange={(e) => setNuevo({ ...nuevo, rol: e.target.value as Rol })}
              >
                {ROLES_MANUALES.map((rol) => (
                  <option key={rol} value={rol}>
                    {rol}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn" type="submit" disabled={guardando}>
              Crear usuario
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
