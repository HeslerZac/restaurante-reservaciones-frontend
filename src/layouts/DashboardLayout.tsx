import { useEffect, useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import {
  Home,
  Users,
  BarChart2,
  Bookmark,
  Grid,
  Calendar,
  Settings,
  ChevronsLeft,
  ChevronsRight,
} from 'react-feather'
import { Header } from '../components/Header'
import { useSocket } from '../state/SocketContext'

const NAV_ITEMS = [
  { to: '/dashboard/hacer-reserva', label: 'Hacer reserva', icon: Home },
  { to: '/dashboard/reservas', label: 'Reservas', icon: Bookmark },
  { to: '/dashboard/mesas', label: 'Mesas', icon: Grid },
  { to: '/dashboard/clientes', label: 'Clientes', icon: Users },
  { to: '/dashboard/reports', label: 'Reportes', icon: BarChart2 },
  { to: '/dashboard/calendario', label: 'Calendario', icon: Calendar },
  { to: '/dashboard/ajustes', label: 'Ajustes', icon: Settings },
] as const

export function DashboardLayout() {
  const socket = useSocket()
  const queryClient = useQueryClient()
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)

  useEffect(() => {
    if (!socket) return
    const handleReservationUpdate = (payload: any) => {
      toast.success(payload?.message || 'Se actualizó una reserva', { icon: '🍽️' })
      queryClient.invalidateQueries({ queryKey: ['reservations'] })
    }
    socket.on('reservation_updated', handleReservationUpdate)
    return () => {
      socket.off('reservation_updated', handleReservationUpdate)
    }
  }, [socket, queryClient])

  const handleToggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileSidebarOpen((prev) => !prev)
    } else {
      setIsSidebarCollapsed((prev) => !prev)
    }
  }

  const closeMobileSidebar = () => setMobileSidebarOpen(false)

  const linkClass = (showText: boolean) =>
    function getLinkClass({ isActive }: { isActive: boolean }) {
      return `flex items-center ${showText ? 'gap-3 px-3 justify-start' : 'justify-center px-2'} rounded-xl py-2 text-sm font-semibold transition-colors ${
        isActive ? 'bg-blue-600/10 text-blue-600' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
      }`
    }

  const SidebarNav = ({
    showText,
    onNavigate,
  }: {
    showText: boolean
    onNavigate?: () => void
  }) => (
    <nav className="space-y-1">
      {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} className={linkClass(showText)} onClick={onNavigate}>
          <Icon size={18} />
          {showText && <span>{label}</span>}
        </NavLink>
      ))}
    </nav>
  )

  return (
    <div className="min-h-screen bg-slate-100">
      <Header onToggleSidebar={handleToggleSidebar} />

      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={closeMobileSidebar}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 rounded-r-3xl bg-white/95 p-6 shadow-xl ring-1 ring-slate-100 transition-transform lg:hidden ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <SidebarNav showText onNavigate={closeMobileSidebar} />
      </aside>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:px-8">
        <aside
          className={`top-24 hidden h-full rounded-2xl bg-white/90 p-4 shadow-sm ring-1 ring-slate-100 transition-all duration-300 lg:sticky lg:flex lg:flex-col ${
            isSidebarCollapsed ? 'w-20' : 'w-64'
          }`}
        >
          <div className="px-2 pb-4 text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">
            {isSidebarCollapsed ? ' ' : 'MENÚ'}
          </div>
          <SidebarNav showText={!isSidebarCollapsed} />
          <button
            type="button"
            className="mt-auto flex items-center justify-center gap-2 rounded-xl border border-slate-200/80 px-3 py-2 text-xs font-semibold text-slate-500 transition hover:border-slate-300 hover:text-slate-700"
            onClick={() => setIsSidebarCollapsed((prev) => !prev)}
          >
            {isSidebarCollapsed ? (
              <>
                <ChevronsRight size={16} /> Expandir
              </>
            ) : (
              <>
                <ChevronsLeft size={16} /> Colapsar
              </>
            )}
          </button>
        </aside>

        <main className="flex-1 rounded-2xl bg-white/90 p-4 shadow-sm ring-1 ring-slate-100 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
