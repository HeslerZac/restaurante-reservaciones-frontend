import { useEffect, useState } from 'react'
import { Modal } from './Modal'
import { api, authHeader } from '../api/client'
import { useAuth } from '../state/AuthContext'
import { useToast } from '../state/ToastContext'
import { humanizeError } from '../utils/i18n'

type Reservation = any

type Props = {
  open: boolean
  onClose: () => void
  reservation: Reservation | null
  onFinalize: (id: string) => void
  onUpdate?: (id: string, payload: { fechaHoraInicio?: string; duracionMinutos?: number; numeroPersonas?: number }) => void
}

const toLocalInput = (iso: string) => {
  const date = new Date(iso)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export const ReservationDetailModal = ({ open, onClose, reservation, onFinalize, onUpdate }: Props) => {
  const [editMode, setEditMode] = useState(false)
  const [inicio, setInicio] = useState('')
  const [duracion, setDuracion] = useState(90)
  const [personas, setPersonas] = useState(2)
  const [mesas, setMesas] = useState<Array<{ id: string; numero: number; capacidad: number; ubicacion: string }>>([])
  const [seleccionMesa, setSeleccionMesa] = useState('')
  const [loadingAvail, setLoadingAvail] = useState(false)
  const { token } = useAuth()
  const { notify } = useToast()

  useEffect(() => {
    if (!reservation) return
    setInicio(toLocalInput(reservation.fechaHoraInicio))
    setDuracion(reservation.duracionMinutos)
    setPersonas(reservation.numeroPersonas)
    setEditMode(false)
    setMesas([])
    setSeleccionMesa('')
  }, [reservation])

  useEffect(() => {
    if (!open) {
      setEditMode(false)
      setMesas([])
      setSeleccionMesa('')
    }
  }, [open])

  if (!reservation) return null
  const end = new Date(new Date(reservation.fechaHoraInicio).getTime() + reservation.duracionMinutos * 60000)
  const isFinal = reservation.estado === 'FINALIZED'

  const buscarMesasDisponibles = async () => {
    if (!token) return
    setLoadingAvail(true)
    try {
      const response = await api.get('/reservations/availability', {
        params: {
          fechaHoraInicio: new Date(inicio).toISOString(),
          duracionMinutos: duracion,
          numeroPersonas: personas,
        },
      })
      setMesas(response.data || [])
      notify({ type: 'info', title: 'Disponibilidad', message: `Encontramos ${(response.data || []).length} mesa(s) libres.` })
    } catch (error) {
      notify({ type: 'error', message: humanizeError(error) })
    } finally {
      setLoadingAvail(false)
    }
  }

  const reasignarMesa = async () => {
    if (!seleccionMesa) {
      notify({ type: 'warning', message: 'Selecciona una mesa para reasignar.' })
      return
    }
    try {
      await api.patch(
        `/reservations/${reservation.id}`,
        { tableId: seleccionMesa },
        { headers: authHeader(token) },
      )
      notify({ type: 'success', message: 'Mesa reasignada correctamente.' })
      onUpdate?.(reservation.id, {})
    } catch (error) {
      notify({ type: 'error', message: humanizeError(error) })
    }
  }

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    onUpdate?.(reservation.id, {
      fechaHoraInicio: new Date(inicio).toISOString(),
      duracionMinutos: duracion,
      numeroPersonas: personas,
    })
  }

  return (
    <Modal open={open} onClose={onClose} title={editMode ? 'Editar reserva' : 'Detalle de reserva'}>
      {!editMode ? (
        <div className="grid gap-2 text-sm">
          <div><span className="font-medium">Cliente:</span> {reservation.client?.nombre} ({reservation.client?.email} · {reservation.client?.telefono})</div>
          <div><span className="font-medium">Personas:</span> {reservation.numeroPersonas}</div>
          <div><span className="font-medium">Inicio:</span> {new Date(reservation.fechaHoraInicio).toLocaleString()}</div>
          <div><span className="font-medium">Duración:</span> {reservation.duracionMinutos} min</div>
          <div><span className="font-medium">Fin estimado:</span> {end.toLocaleString()}</div>
          <div><span className="font-medium">Mesa:</span> {reservation.table ? `#${reservation.table.numero} · ${reservation.table.ubicacion}` : 'Sin asignar'}</div>
          <div><span className="font-medium">Estado:</span> {isFinal ? 'FINALIZADA' : reservation.estado}</div>
        </div>
      ) : (
        <form className="grid gap-4 text-sm" onSubmit={onSubmit}>
          <label className="grid gap-1">
            <span>Fecha y hora</span>
            <input type="datetime-local" className="input" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="grid gap-1">
              <span>Duración (min)</span>
              <input type="number" min={15} step={15} className="input" value={duracion} onChange={(e) => setDuracion(Number(e.target.value))} />
            </label>
            <label className="grid gap-1">
              <span>Personas</span>
              <input type="number" min={1} className="input" value={personas} onChange={(e) => setPersonas(Number(e.target.value))} />
            </label>
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <span className="font-medium">Reasignar mesa</span>
              <button type="button" className="btn-outline" onClick={buscarMesasDisponibles}>
                {loadingAvail ? 'Buscando...' : 'Consultar disponibilidad'}
              </button>
            </div>
            {mesas.length > 0 && (
              <div className="grid md:grid-cols-2 gap-2">
                {mesas.map((mesa) => (
                  <label
                    key={mesa.id}
                    className={`border rounded p-2 cursor-pointer flex items-center gap-2 ${seleccionMesa === mesa.id ? 'ring-2 ring-blue-500' : ''}`}
                  >
                    <input
                      type="radio"
                      name="mesa"
                      className="accent-blue-600"
                      checked={seleccionMesa === mesa.id}
                      onChange={() => setSeleccionMesa(mesa.id)}
                    />
                    <span>Mesa #{mesa.numero} · {mesa.capacidad} pax · {mesa.ubicacion}</span>
                  </label>
                ))}
              </div>
            )}
            {mesas.length > 0 && (
              <div className="flex justify-end">
                <button type="button" className="btn" onClick={reasignarMesa}>
                  Aplicar mesa
                </button>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" className="btn-outline" onClick={() => setEditMode(false)}>
              Cancelar
            </button>
            <button className="btn" type="submit">
              Aplicar cambios
            </button>
          </div>
        </form>
      )}

      <div className="flex justify-between gap-2 mt-4">
        {!editMode && !isFinal && (
          <button className="btn-outline" onClick={() => setEditMode(true)}>
            Editar
          </button>
        )}
        <div className="flex gap-2 ml-auto">
          <button className="btn-outline" onClick={onClose}>
            Cerrar
          </button>
          {!isFinal && (
            <button className="btn" onClick={() => onFinalize(reservation.id)}>
              Finalizar
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
