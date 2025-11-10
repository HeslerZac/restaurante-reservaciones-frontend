import { type FormEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../state/AuthContext'
import { humanizeError } from '../utils/i18n'

export function Login() {
  const [username, setUsername] = useState('admin')
  const [password, setPassword] = useState('admin123')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { setToken } = useAuth()

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      setError(null)
      setLoading(true)
      const { data } = await api.post('/auth/login', { username, password })
      setToken(data.access_token)
      navigate('/dashboard')
    } catch (err: any) {
      setError(humanizeError(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="relative w-full max-w-5xl px-4">
      <div className="pointer-events-none absolute -top-12 left-1/2 h-40 w-40 -translate-x-1/2 rounded-full bg-gradient-to-br from-indigo-300 via-sky-200 to-purple-300 opacity-60 blur-3xl" />
      <div className="relative flex flex-col items-center gap-10">
        <div className="text-center space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.35em] text-indigo-500">Restaurante Aurora</p>
          <h1 className="text-4xl font-bold text-slate-900">Bienvenido de nuevo</h1>
          <p className="text-slate-500 text-sm md:text-base">
            Inicia sesión para gestionar reservas, clientes y mesas con visibilidad total.
          </p>
        </div>

        <div className="w-full max-w-md overflow-hidden rounded-[28px] border border-white/50 bg-white/80 p-8 shadow-2xl backdrop-blur-xl">
          <div className="pointer-events-none absolute inset-x-16 -top-20 h-40 rounded-full bg-gradient-to-r from-indigo-400 via-fuchsia-400 to-sky-400 opacity-40 blur-3xl" />
          <form onSubmit={onSubmit} className="relative space-y-6">
            {error && <div className="rounded-xl border border-rose-100 bg-rose-50 px-4 py-2 text-sm text-rose-600">{error}</div>}
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Usuario</label>
              <input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input"
                placeholder="admin"
                autoComplete="username"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-slate-700">Contraseña</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="input"
                placeholder="••••••••"
                autoComplete="current-password"
              />
            </div>
            <button className="btn w-full" disabled={loading}>
              {loading ? 'Ingresando...' : 'Iniciar sesión'}
            </button>
            <p className="text-xs text-center text-slate-400">Demo: admin / admin123</p>
          </form>
        </div>
      </div>
    </div>
  )
}
