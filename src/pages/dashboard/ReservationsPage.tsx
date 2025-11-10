import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, authHeader } from '../../api/client'
import { useAuth } from '../../state/AuthContext'
import { TableMonitor } from '../../components/TableMonitor'
import { useEffect, useMemo, useState } from 'react'
import { Pagination } from '../../components/Pagination'
import { ReservationDetailModal } from '../../components/ReservationDetailModal'
import { useToast } from '../../state/ToastContext'
import { humanizeError } from '../../utils/i18n'
import { NotificationBanner } from '../../components/NotificationBanner'

export function ReservationsPage() {
  const { token } = useAuth()
  const qc = useQueryClient()
  const [estado, setEstado] = useState<string>('')
  const [date, setDate] = useState<string>('')
  const [q, setQ] = useState('')
  const [dq, setDq] = useState('')
  const pageSize = 10
  const [page, setPage] = useState(1)

  const { data: fetched, isLoading } = useQuery({
    queryKey: ['reservations', estado, date],
    queryFn: async () => {
      const params: any = {}
      if (estado) params.estado = estado
      if (date) {
        const from = new Date(date)
        from.setHours(0, 0, 0, 0)
        const to = new Date(date)
        to.setHours(23, 59, 59, 999)
        params.from = from.toISOString()
        params.to = to.toISOString()
      }
      return (
        await api.get('/reservations', { headers: authHeader(token), params })
      ).data
    },
  })

  const [tableFilter, setTableFilter] = useState<string | null>(null)
  const [selected, setSelected] = useState<any | null>(null)
  const [openDetail, setOpenDetail] = useState(false)
  const { notify } = useToast()

  const filtered = useMemo(() => {
    const base = (fetched || []) as any[]
    const byTable = tableFilter ? base.filter((r) => r.table?.id === tableFilter) : base
    const query = dq.trim().toLowerCase()
    const searched = query ? byTable.filter((r) => r.client?.nombre?.toLowerCase().includes(query)) : byTable
    const withFlags = searched.map((r) => {
      const end = new Date(new Date(r.fechaHoraInicio).getTime() + r.duracionMinutos * 60000)
      const isPast = Date.now() > end.getTime()
      const isFinal = r.estado === 'FINALIZED' || isPast
      return { ...r, __isPast: isPast, __final: isFinal }
    })
    withFlags.sort((a, b) => {
      if (a.__final && !b.__final) return 1
      if (!a.__final && b.__final) return -1
      return new Date(a.fechaHoraInicio).getTime() - new Date(b.fechaHoraInicio).getTime()
    })
    return withFlags
  }, [fetched, dq, tableFilter])
  // debounce q -> dq
  useEffect(() => {
    const t = setTimeout(()=> setDq(q), 300)
    return () => clearTimeout(t)
  }, [q])

  const total = filtered.length
  const start = (page - 1) * pageSize
  const pageData = filtered.slice(start, start + pageSize)

  const updateStatus = useMutation({
    mutationFn: async ({
      id,
      estado,
    }: {
      id: string
      estado: 'CONFIRMED' | 'CANCELLED'
    }) =>
      (
        await api.patch(
          `/reservations/${id}/status`,
          { estado },
          { headers: authHeader(token) }
        )
      ).data,
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: ['reservations'] })
      const prev = qc.getQueryData(['reservations', estado, date]) as any[] | undefined
      if (prev) {
        const copy = prev.map(r => r.id === vars.id ? { ...r, estado: vars.estado } : r)
        qc.setQueryData(['reservations', estado, date], copy)
      }
      return { prev }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) qc.setQueryData(['reservations', estado, date], ctx.prev)
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['reservations'] }),
  })

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return 'bg-green-100 text-green-800'
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800'
      case 'CANCELLED':
        return 'bg-red-100 text-red-800'
      case 'FINALIZED':
        return 'bg-slate-200 text-slate-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const translateStatus = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return 'CONFIRMADA'
      case 'PENDING':
        return 'PENDIENTE'
      case 'CANCELLED':
        return 'CANCELADA'
      case 'FINALIZED':
        return 'FINALIZADA'
      default:
        return status
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="container mx-auto space-y-8">
        <h1 className="text-3xl font-semibold text-gray-800">Reservas</h1>

        <div className="rounded-2xl border border-slate-100 bg-white/90 p-6 shadow-sm">
          <NotificationBanner />
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-700">Estado Actual de las Mesas</h2>
            {tableFilter && (
              <button className="btn-outline" onClick={() => { setTableFilter(null); setPage(1) }}>Quitar filtro</button>
            )}
          </div>
          <TableMonitor onSelect={(id) => { setTableFilter(id); setPage(1) }} />
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white/90 p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-gray-700 mb-4">
            Filtrar Reservas
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <input
              type="date"
              className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={date}
              onChange={(e) => {
                setPage(1)
                setDate(e.target.value)
              }}
            />
            <select
              className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={estado}
              onChange={(e) => {
                setPage(1)
                setEstado(e.target.value)
              }}
            >
              <option value="">Todos los estados</option>
              <option value="PENDING">Pendiente</option>
              <option value="CONFIRMED">Confirmada</option>
              <option value="CANCELLED">Cancelada</option>
              <option value="FINALIZED">Finalizada</option>
            </select>
            <input
              className="w-full p-3 bg-gray-50 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Buscar por cliente"
              value={q}
              onChange={(e) => {
                setPage(1)
                setQ(e.target.value)
              }}
            />
          </div>

          {isLoading ? (
            <div className="text-center py-8">
              <p className="text-gray-500">Cargando reservas...</p>
            </div>
          ) : total > 0 ? (
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Cliente
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Personas
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Fecha y Hora
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Estado
                    </th>
                    <th className="py-3 px-6 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Acciones
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {pageData.map((r: any) => (
                    <tr key={r.id} className={r.__final ? 'opacity-80' : ''}>
                      <td className="py-4 px-6 whitespace-nowrap">
                        {r.client?.nombre}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        {r.numeroPersonas}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        {new Date(r.fechaHoraInicio).toLocaleString()}
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className={`px-3 py-1 text-xs font-semibold rounded-full ${getStatusBadge(r.__final ? 'FINALIZED' : r.estado)}`}>
                          {translateStatus(r.__final ? 'FINALIZED' : r.estado)}
                        </span>
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap flex gap-2">
                        <button className="btn-outline" onClick={() => { setSelected(r); setOpenDetail(true) }}>Ver detalle</button>
                        {!r.__final && (
                          <>
                            <button
                              className="rounded-xl bg-emerald-500 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-emerald-600"
                              onClick={() => updateStatus.mutate({ id: r.id, estado: 'CONFIRMED' })}
                            >
                              Confirmar
                            </button>
                            <button
                              className="rounded-xl bg-rose-500 px-4 py-2 font-semibold text-white shadow-sm transition hover:bg-rose-600"
                              onClick={() => updateStatus.mutate({ id: r.id, estado: 'CANCELLED' })}
                            >
                              Cancelar
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="flex justify-center mt-6">
                <Pagination
                  page={page}
                  pageSize={pageSize}
                  total={total}
                  onPage={setPage}
                />
              </div>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-400">
                No se encontraron reservas con los filtros seleccionados.
              </p>
            </div>
          )}
        </div>
      </div>
      <ReservationDetailModal
        open={openDetail}
        reservation={selected}
        onClose={() => setOpenDetail(false)}
        onFinalize={async (id) => {
          try {
            await api.patch(`/reservations/${id}/status`, { estado: 'FINALIZED' }, { headers: authHeader(token) })
            notify({ type: 'success', title: 'Acción completada', message: 'La reserva fue finalizada.' })
            setOpenDetail(false)
            qc.invalidateQueries({ predicate: (q) => Array.isArray(q.queryKey) && q.queryKey[0] === 'reservations' })
          } catch (e:any) {
            notify({ type: 'error', message: humanizeError(e) })
          }
        }}
        onUpdate={async (id, payload) => {
          try {
            await api.patch(`/reservations/${id}`, payload, { headers: authHeader(token) })
            notify({ type: 'success', title: 'Cambios guardados', message: 'La reserva se actualizó correctamente.' })
            setOpenDetail(false)
            qc.invalidateQueries({ predicate: (q) => Array.isArray(q.queryKey) && q.queryKey[0] === 'reservations' })
          } catch (e: any) {
            notify({ type: 'error', message: humanizeError(e) })
          }
        }}
      />
    </div>
  )
}
