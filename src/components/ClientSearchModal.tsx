import { useEffect, useMemo, useState } from 'react'
import { Modal } from './Modal'
import { api, authHeader } from '../api/client'
import { useAuth } from '../state/AuthContext'

type Client = { id: string; nombre: string; email: string; telefono: string; puntos?: number }

type Props = {
  open: boolean
  onClose: () => void
  onSelect: (client: Client) => void
  initialQuery?: string
}

export const ClientSearchModal = ({ open, onClose, onSelect, initialQuery = '' }: Props) => {
  const [q, setQ] = useState(initialQuery)
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<Client[]>([])
  const { token } = useAuth()

  useEffect(() => {
    if (!open) return
    setQ(initialQuery)
  }, [open, initialQuery])

  useEffect(() => {
    if (!open || !token) return
    let cancelled = false
    const fetchClients = async () => {
      setLoading(true)
      try {
        const normalizedPhone = q.replace(/[^0-9]/g, '')
        const queryParam = q.includes('@') ? q.trim().toLowerCase() : normalizedPhone
        const response = await api.get('/clients', {
          headers: authHeader(token),
          params: queryParam ? { q: queryParam } : {},
        })
        if (!cancelled) setData(response.data || [])
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    fetchClients()
    return () => {
      cancelled = true
    }
  }, [open, q, token])

  const filtered = useMemo(() => {
    if (!q) return data
    const text = q.toLowerCase()
    return data.filter((client) =>
      `${client.nombre} ${client.email} ${client.telefono}`.toLowerCase().includes(text),
    )
  }, [data, q])

  return (
    <Modal open={open} onClose={onClose} title="Buscar cliente frecuente">
      <div className="grid gap-3">
        <input
          className="input"
          placeholder="Nombre, email o teléfono"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="text-xs text-gray-500">
          {loading ? 'Cargando clientes...' : `${filtered.length} resultado(s)`}
        </div>
        <div className="max-h-72 overflow-auto border rounded divide-y">
          {filtered.map((client) => (
            <button
              key={client.id}
              className="w-full text-left px-3 py-2 hover:bg-slate-50 transition"
              onClick={() => {
                onSelect(client)
                onClose()
              }}
            >
              <div className="font-medium">{client.nombre}</div>
              <div className="text-xs text-gray-600 flex justify-between">
                <span>{client.email || 'Sin email'}</span>
                <span>{client.telefono}</span>
              </div>
              <div className="text-[11px] text-emerald-600 mt-1">Puntos: {client.puntos ?? 0}</div>
            </button>
          ))}
          {!loading && filtered.length === 0 && (
            <div className="p-3 text-sm text-gray-500">No encontramos coincidencias.</div>
          )}
        </div>
      </div>
    </Modal>
  )
}

