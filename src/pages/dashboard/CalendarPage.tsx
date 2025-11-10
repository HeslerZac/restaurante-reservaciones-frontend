import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { api, authHeader } from '../../api/client'
import { useAuth } from '../../state/AuthContext'

type Reservation = {
  id: string
  fechaHoraInicio: string
  duracionMinutos: number
  client: { nombre: string }
  table?: { id: string; numero: number }
}

const timeFormatter = new Intl.DateTimeFormat('es-GT', {
  hour: '2-digit',
  minute: '2-digit',
})
const dateFormatter = new Intl.DateTimeFormat('es-GT', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export function CalendarPage() {
  const { token } = useAuth()
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))

  const { data, isLoading } = useQuery({
    queryKey: ['calendar', date],
    queryFn: async () => {
      const d = new Date(date)
      const from = new Date(d)
      from.setHours(0, 0, 0, 0)
      const to = new Date(d)
      to.setHours(23, 59, 59, 999)
      const res = await api.get('/reservations', {
        headers: authHeader(token),
        params: { from: from.toISOString(), to: to.toISOString() },
      })
      return res.data as Reservation[]
    },
  })

  const byTable = useMemo(() => {
    const map = new Map<number, Reservation[]>()
    ;(data || []).forEach((reservation) => {
      const num = reservation.table?.numero ?? 0
      const list = map.get(num) || []
      list.push(reservation)
      map.set(num, list)
    })
    map.forEach((list) => list.sort((a, b) => new Date(a.fechaHoraInicio).getTime() - new Date(b.fechaHoraInicio).getTime()))
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0])
  }, [data])

  const selectedDate = new Date(date)
  const prettyDate = Number.isNaN(selectedDate.getTime()) ? '' : dateFormatter.format(selectedDate)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-indigo-500">Calendario</p>
          <h1 className="text-3xl font-bold text-slate-900">Agenda del día</h1>
          <p className="text-sm text-slate-500">Explora las reservas confirmadas por mesa para la fecha seleccionada.</p>
        </div>
        <label className="grid text-sm font-semibold text-slate-600">
          <span>Fecha</span>
          <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>

      <div className="rounded-2xl border border-white/60 bg-white/90 p-5 shadow-sm ring-1 ring-slate-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Resumen</p>
              <p className="text-lg font-semibold text-slate-900">{prettyDate}</p>
            </div>
            <span className="rounded-full bg-indigo-50 px-4 py-1 text-xs font-semibold text-indigo-600">
              {data?.length ?? 0} reservas
            </span>
          </div>
        </div>

      {isLoading ? (
        <div className="rounded-2xl border border-slate-100 bg-white/90 p-8 text-center text-slate-400">Cargando…</div>
      ) : byTable.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white/90 p-10 text-center text-slate-400">
          No hay reservas para esta fecha.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {byTable.map(([numero, list]) => (
            <div key={numero} className="space-y-3 rounded-3xl border border-slate-100 bg-white/95 p-5 shadow-sm ring-1 ring-white/60">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-slate-400">Mesa</p>
                  <h2 className="text-lg font-semibold text-slate-900">{numero === 0 ? 'Sin asignar' : `#${numero}`}</h2>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                  {list.length} reservas
                </span>
              </div>
              <div className="space-y-2">
                {list.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-sm text-slate-400">
                    Sin reservas asignadas
                  </div>
                )}
                {list.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-2xl border border-slate-200 px-4 py-3 text-sm shadow-sm transition hover:border-indigo-200 hover:shadow-md"
                  >
                    <div className="font-semibold text-slate-900">{r.client?.nombre}</div>
                    <div className="text-xs text-slate-500">
                      {timeFormatter.format(new Date(r.fechaHoraInicio))} · {r.duracionMinutos} min
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
