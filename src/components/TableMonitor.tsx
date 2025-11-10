import { useQuery } from '@tanstack/react-query'
import { api, authHeader } from '../api/client'
import { useAuth } from '../state/AuthContext'

type Table = { id: string; numero: number; capacidad: number; ubicacion: string }
type Reservation = {
  id: string
  fechaHoraInicio: string
  duracionMinutos: number
  estado: 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'FINALIZED'
  table?: Table | null
  client?: { nombre: string }
}

const overlaps = (start: Date, minutes: number, reference: Date) => {
  const end = new Date(start.getTime() + minutes * 60000)
  return reference >= start && reference <= end
}

export const TableMonitor = ({ onSelect }: { onSelect?: (tableId: string) => void }) => {
  const { token } = useAuth()

  const { data: tables } = useQuery<Table[]>({
    queryKey: ['tables'],
    queryFn: async () => (await api.get('/tables', { headers: authHeader(token) })).data,
  })

  const todayFrom = new Date()
  todayFrom.setHours(0, 0, 0, 0)
  const todayTo = new Date()
  todayTo.setHours(23, 59, 59, 999)

  const { data: reservations } = useQuery<Reservation[]>({
    queryKey: ['reservations', 'today'],
    queryFn: async () =>
      (
        await api.get('/reservations', {
          headers: authHeader(token),
          params: { from: todayFrom.toISOString(), to: todayTo.toISOString() },
        })
      ).data,
  })

  const now = new Date()

  return (
    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
      {tables?.map((mesa) => {
        const currentReservation = reservations?.find((res) => {
          if (!res.table || res.table.id !== mesa.id) return false
          if (res.estado === 'CANCELLED' || res.estado === 'FINALIZED') return false
          return overlaps(new Date(res.fechaHoraInicio), res.duracionMinutos, now)
        })

        const status = currentReservation
          ? currentReservation.estado === 'CONFIRMED'
            ? 'Ocupada'
            : 'Asignada'
          : 'Disponible'

        const statusClasses =
          status === 'Disponible'
            ? 'border-emerald-200 bg-emerald-50'
            : status === 'Asignada'
              ? 'border-amber-200 bg-amber-50'
              : 'border-rose-200 bg-rose-50'

        return (
          <button
            type="button"
            key={mesa.id}
            onClick={() => onSelect?.(mesa.id)}
            className={`text-left rounded-2xl border px-4 py-3 transition hover:-translate-y-0.5 hover:shadow ${statusClasses}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold text-slate-900">Mesa #{mesa.numero}</p>
                <p className="text-xs text-slate-500">Capacidad: {mesa.capacidad} personas</p>
              </div>
              <span className="text-xs font-semibold text-slate-600">{status}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Ubicación: {mesa.ubicacion || 'General'}</p>
            {currentReservation && (
              <p className="mt-2 text-[11px] text-slate-500">
                Reserva: {currentReservation.client?.nombre || 'Sin nombre'}
              </p>
            )}
          </button>
        )
      })}
    </div>
  )
}
