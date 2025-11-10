import { Link, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { Menu } from 'react-feather'
import { useAuth } from '../state/AuthContext'

type Props = {
  onToggleSidebar?: () => void
}

export const Header = ({ onToggleSidebar }: Props) => {
  const { isAuthenticated, logout, user } = useAuth()
  const navigate = useNavigate()
  const [isDropdownOpen, setIsDropdownOpen] = useState(false)

  const onLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 shadow-sm backdrop-blur">
      <div className="container mx-auto flex items-center justify-between px-6 py-3">
        <div className="flex items-center gap-4">
          {isAuthenticated && onToggleSidebar && (
            <button
              onClick={onToggleSidebar}
              className="rounded-full border border-slate-200 bg-white/80 p-2 text-slate-500 transition hover:border-blue-200 hover:text-blue-600 lg:hidden"
            >
              <Menu size={20} />
            </button>
          )}
          <Link
            to={isAuthenticated ? '/dashboard' : '/'}
            className="text-xl font-semibold tracking-tight text-slate-800"
          >
            Restaurante Aurora
          </Link>
        </div>
        <div className="flex items-center gap-4">
          {!isAuthenticated ? (
            <Link to="/login" className="btn">
              Iniciar sesión
            </Link>
          ) : (
            <div className="relative">
              <button
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-600 shadow-inner transition hover:bg-slate-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-500"
              >
                <span className="text-base font-semibold">
                  {user?.nombre?.charAt(0).toUpperCase() || 'A'}
                </span>
              </button>
              {isDropdownOpen && (
                <div className="absolute right-0 mt-3 w-52 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl">
                  <div className="mb-3">
                    <p className="text-sm font-semibold text-slate-900">{user?.nombre}</p>
                    <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                  </div>
                  <button
                    onClick={onLogout}
                    className="w-full rounded-xl bg-slate-900 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                  >
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}


