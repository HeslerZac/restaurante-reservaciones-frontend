import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api, authHeader } from '../../api/client'
import { useAuth } from '../../state/AuthContext'
import { useEffect, useMemo, useState } from 'react'
import { Modal } from '../../components/Modal'

type Client = {
  id: string
  nombre: string
  email: string
  telefono: string
  puntos: number
}

type ClientDto = {
  nombre: string
  email: string
  telefono: string
}

type Reservation = {
  id: string
  fechaHoraInicio: string
  estado: string
  table: { numero: number } | null
}

type ClientDetail = Client & { reservas: Reservation[] }

export function ClientsPage() {
  const { token } = useAuth()
  const queryClient = useQueryClient()
  const [q, setQ] = useState('')
  const [dq, setDq] = useState('')
  const [selected, setSelected] = useState<ClientDetail | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingClient, setEditingClient] = useState<Client | null>(null)
  const [formState, setFormState] = useState<ClientDto>({
    nombre: '',
    email: '',
    telefono: '',
  })

  const { data: clients = [], isLoading } = useQuery<Client[]>({
    queryKey: ['clients'],
    queryFn: async () =>
      (await api.get('/clients', { headers: authHeader(token) })).data,
  })

  const createMutation = useMutation({
    mutationFn: (newClient: ClientDto) =>
      api.post('/clients', newClient, { headers: authHeader(token) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] })
      closeModal()
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, ...updatedClient }: Client) =>
      api.patch(`/clients/${id}`, updatedClient, { headers: authHeader(token) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] })
      closeModal()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      api.delete(`/clients/${id}`, { headers: authHeader(token) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clients'] })
      if (selected?.id === selected?.id) {
        setSelected(null)
      }
    },
  })

  const filtered = useMemo(
    () =>
      clients.filter((c) =>
        `${c.nombre} ${c.email} ${c.telefono}`
          .toLowerCase()
          .includes(dq.toLowerCase())
      ),
    [clients, dq]
  )
  useEffect(() => {
    const t = setTimeout(()=> setDq(q), 300)
    return () => clearTimeout(t)
  }, [q])

  const openDetail = async (client: Client) => {
    const detail = await api.get(`/clients/${client.id}/reservations`, {
      headers: authHeader(token),
    })
    setSelected(detail.data)
  }

  const openModal = (client: Client | null = null) => {
    setEditingClient(client)
    setFormState(
      client
        ? { nombre: client.nombre, email: client.email, telefono: client.telefono }
        : { nombre: '', email: '', telefono: '' }
    )
    setIsModalOpen(true)
  }

  const closeModal = () => {
    setIsModalOpen(false)
    setEditingClient(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (editingClient) {
      updateMutation.mutate({ id: editingClient.id, ...formState, puntos: editingClient.puntos })
    } else {
      createMutation.mutate(formState)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setFormState((prev) => ({ ...prev, [name]: value }))
  }

  if (isLoading) return <p>Cargando clientes...</p>

  return (
    <div className="min-h-screen bg-slate-50 p-8">
      <div className="container mx-auto space-y-8">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-semibold text-gray-800">Clientes</h1>
          <button onClick={() => openModal()} className="btn">
            Agregar Cliente
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-6">
            <div className="rounded-2xl border border-slate-100 bg-white/90 p-6 shadow-sm">
              <input
                className="input w-full"
                placeholder="Buscar por nombre, email o teléfono"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
              {filtered.map((c) => (
                <div key={c.id} className="rounded-2xl border border-slate-100 bg-white/90 p-4 shadow-sm">
                  <div className="flex justify-between items-start">
                    <button className="text-left" onClick={() => openDetail(c)}>
                      <div className="font-semibold text-gray-800">{c.nombre}</div>
                      <div className="text-sm text-gray-500">{c.email}</div>
                      <div className="text-xs text-emerald-600 font-semibold mt-1">Puntos: {c.puntos ?? 0}</div>
                    </button>
                    <div className="flex gap-2 flex-shrink-0">
                      <button
                        onClick={() => openModal(c)}
                        className="rounded-lg bg-amber-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-amber-600"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => deleteMutation.mutate(c.id)}
                        className="rounded-lg bg-rose-500 px-3 py-1 text-xs font-semibold text-white transition hover:bg-rose-600"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="md:col-span-2">
            <div className="min-h-[400px] rounded-2xl border border-slate-100 bg-white/90 p-6 shadow-sm">
              {!selected ? (
                <div className="flex justify-center items-center h-full"><p className="text-gray-400">Selecciona un cliente para ver su historial</p></div>
              ) : (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-2xl font-semibold">{selected.nombre}</h2>
                    <p className="text-gray-500">Puntos: {selected.puntos ?? 0}</p>
                  </div>
                  <div className="space-y-4 mt-6">
                    <h3 className="text-xl font-medium">Historial de Reservas</h3>
                    {selected.reservas?.length > 0 ? (
                      selected.reservas.map((r) => (
                        <div key={r.id} className="border rounded-lg p-4">
                          <div className="flex justify-between items-center">
                            <span className="font-medium">{new Date(r.fechaHoraInicio).toLocaleString()}</span>
                            <span className={`px-2 py-1 text-xs rounded-full ${r.estado === 'CONFIRMED' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}`}>{r.estado}</span>
                          </div>
                          <div className="text-sm text-gray-500 mt-2">Mesa: {r.table ? `#${r.table.numero}` : 'N/A'}</div>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-400">No hay historial de reservas.</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Modal open={isModalOpen} onClose={closeModal} title={editingClient ? 'Editar Cliente' : 'Agregar Cliente'}>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <div>
              <label className="block mb-1">Nombre</label>
              <input name="nombre" value={formState.nombre} onChange={handleInputChange} className="input w-full" required />
            </div>
            <div>
              <label className="block mb-1">Email</label>
              <input type="email" name="email" value={formState.email} onChange={handleInputChange} className="input w-full" required />
            </div>
            <div>
              <label className="block mb-1">teléfono</label>
              <input name="telefono" value={formState.telefono} onChange={handleInputChange} className="input w-full" required />
            </div>
          </div>
          <div className="flex justify-end gap-4 mt-6">
            <button type="button" onClick={closeModal} className="btn-outline">Cancelar</button>
            <button type="submit" className="btn" disabled={createMutation.isPending || updateMutation.isPending}>Guardar</button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
