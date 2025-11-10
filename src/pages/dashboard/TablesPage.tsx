import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { Modal } from '../../components/Modal'
import { api, authHeader } from '../../api/client'
import { useAuth } from '../../state/AuthContext'

type Table = {
  id: string
  numero: number
  capacidad: number
  ubicacion: string
}

type TableDto = {
  numero: number
  capacidad: number
  ubicacion: string
}

export function TablesPage() {
  const { token } = useAuth()
  const queryClient = useQueryClient()

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedTable, setSelectedTable] = useState<Table | null>(null)
  const [formState, setFormState] = useState<TableDto>({ numero: 0, capacidad: 2, ubicacion: '' })

  const { data: tables = [], isLoading } = useQuery<Table[]>({
    queryKey: ['tables'],
    queryFn: async () => (await api.get('/tables', { headers: authHeader(token) })).data,
  })

  const handleMutationError = (error: any) => {
    const message = error?.response?.data?.message || 'Ocurrió un error.'
    toast.error(message)
  }

  const createMutation = useMutation({
    mutationFn: (newTable: TableDto) => api.post('/tables', newTable, { headers: authHeader(token) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] })
      toast.success('Mesa creada con éxito.')
      closeModal()
    },
    onError: handleMutationError,
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, ...updatedTable }: TableDto & { id: string }) =>
      api.patch(`/tables/${id}`, updatedTable, { headers: authHeader(token) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] })
      toast.success('Mesa actualizada con éxito.')
      closeModal()
    },
    onError: handleMutationError,
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(`/tables/${id}`, { headers: authHeader(token) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tables'] })
      toast.success('Mesa eliminada.')
    },
    onError: handleMutationError,
  })

  const openModal = (table: Table | null = null) => {
    setSelectedTable(table)
    setFormState(
      table
        ? { numero: table.numero, capacidad: table.capacidad, ubicacion: table.ubicacion }
        : { numero: 0, capacidad: 2, ubicacion: '' },
    )
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setSelectedTable(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedTable) {
      updateMutation.mutate({ id: selectedTable.id, ...formState })
    } else {
      createMutation.mutate(formState)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormState((prev) => ({
      ...prev,
      [name]: name === 'numero' || name === 'capacidad' ? parseInt(value) : value,
    }))
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500">Inventario</p>
          <h1 className="text-3xl font-bold text-slate-900">Gestionar mesas</h1>
          <p className="text-sm text-slate-500">Administra los espacios disponibles y mantén la ocupación al día.</p>
        </div>
        <button onClick={() => openModal()} className="btn shadow-lg shadow-indigo-500/25">
          Agregar mesa
        </button>
      </div>

      {isLoading ? (
        <p className="rounded-2xl border border-slate-200 bg-white/90 p-6 text-center text-slate-400">Cargando mesas…</p>
      ) : (
        <div className="rounded-2xl border border-white/60 bg-white/90 p-4 shadow-sm ring-1 ring-slate-100">
          <div className="overflow-x-auto">
            <table className="min-w-[640px] w-full">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-3 px-4">Número</th>
                  <th className="py-3 px-4">Capacidad</th>
                  <th className="py-3 px-4">Ubicación</th>
                  <th className="py-3 px-4">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {tables.map((table, index) => (
                  <tr
                    key={table.id}
                    className={`text-sm ${index % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'} transition hover:bg-indigo-50/60`}
                  >
                    <td className="py-4 px-4 font-semibold text-slate-800">#{table.numero}</td>
                    <td className="py-4 px-4">{table.capacidad} persona(s)</td>
                    <td className="py-4 px-4 capitalize">{table.ubicacion || '—'}</td>
                    <td className="py-4 px-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => openModal(table)}
                          className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700 transition hover:border-amber-300"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => deleteMutation.mutate(table.id)}
                          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600 transition hover:border-rose-300"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

  <Modal open={isModalOpen} onClose={closeModal}>
        <div className="space-y-4">
          <h2 className="text-2xl font-bold">
            {selectedTable ? 'Editar mesa' : 'Agregar nueva mesa'}
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-semibold text-slate-700">
                Número
                <input
                  name="numero"
                  type="number"
                  value={formState.numero}
                  onChange={handleInputChange}
                  className="input mt-1"
                />
              </label>
              <label className="text-sm font-semibold text-slate-700">
                Capacidad
                <input
                  name="capacidad"
                  type="number"
                  value={formState.capacidad}
                  onChange={handleInputChange}
                  className="input mt-1"
                />
              </label>
            </div>
            <label className="text-sm font-semibold text-slate-700">
              Ubicación
              <input
                name="ubicacion"
                type="text"
                value={formState.ubicacion}
                onChange={handleInputChange}
                className="input mt-1"
              />
            </label>
            <div className="flex flex-wrap items-center justify-end gap-3 pt-4">
              <button type="button" onClick={closeModal} className="btn-outline">
                Cancelar
              </button>
              <button
                type="submit"
                className="btn"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {selectedTable ? 'Guardar cambios' : 'Crear mesa'}
              </button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  )
}
