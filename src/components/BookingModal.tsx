import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { api } from '../api/client'
import { Modal } from './Modal'
import toast from 'react-hot-toast'

type Table = {
  id: string
  numero: number
  capacidad: number
  ubicacion: string
}

type AvailabilityParams = {
  fechaHoraInicio: string
  duracionMinutos: number
  numeroPersonas: number
}

type ClientDetails = {
  nombre: string
  email: string
  telefono: string
}

type Props = {
  open: boolean
  onClose: () => void
  onSuccess: () => void
}

export function BookingModal({ open, onClose, onSuccess }: Props) {
  const [step, setStep] = useState(1)
  const [params, setParams] = useState<AvailabilityParams>({
    fechaHoraInicio: '',
    duracionMinutos: 60,
    numeroPersonas: 2,
  })
  const [availableTables, setAvailableTables] = useState<Table[]>([])
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null)
  const [clientDetails, setClientDetails] = useState<ClientDetails>({
    nombre: '',
    email: '',
    telefono: '',
  })
  const [error, setError] = useState<string | null>(null)

  const availabilityMutation = useMutation({
    mutationFn: (vars: AvailabilityParams) =>
      api.get('/reservations/availability', { params: vars }),
    onSuccess: (data) => {
      setError(null)
      setAvailableTables(data.data)
      setStep(2)
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Error al buscar disponibilidad.'
      setError(message)
      toast.error(message)
    },
  })

  const bookingMutation = useMutation({
    mutationFn: (vars: any) => api.post('/reservations/public', vars),
    onSuccess: () => {
      toast.success('¡Reserva creada con éxito!')
      onSuccess()
      handleClose()
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Error al crear la reserva.'
      toast.error(message)
    },
  })

  const handleParamChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setParams((prev) => {
      if (name === 'numeroPersonas' || name === 'duracionMinutos') {
        const parsedValue = parseInt(value, 10);
        return {
          ...prev,
          [name]: isNaN(parsedValue) ? 0 : parsedValue,
        };
      }
      return {
        ...prev,
        [name]: value,
      };
    });
  }

  const handleClientChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target
    setClientDetails((prev) => ({ ...prev, [name]: value }))
  }

  const handleCheckAvailability = (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    availabilityMutation.mutate(params)
  }

  const handleSelectTable = (tableId: string) => {
    setSelectedTableId(tableId)
    setStep(3)
  }

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedTableId) return
    bookingMutation.mutate({
      ...params,
      ...clientDetails,
      tableId: selectedTableId,
    })
  }

  const handleClose = () => {
    setStep(1)
    setAvailableTables([])
    setSelectedTableId(null)
    setError(null)
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title="Crear una Reserva">
      {step === 1 && (
        <form onSubmit={handleCheckAvailability}>
          <h3 className="font-semibold mb-4">1. Busca Disponibilidad</h3>
          {error && <div className="text-red-500 bg-red-100 p-3 rounded-lg mb-4">{error}</div>}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block mb-1">Fecha y Hora</label>
              <input type="datetime-local" name="fechaHoraInicio" value={params.fechaHoraInicio} onChange={handleParamChange} className="input w-full" required />
            </div>
            <div>
              <label className="block mb-1">Personas</label>
              <input type="number" name="numeroPersonas" value={params.numeroPersonas} onChange={handleParamChange} className="input w-full" min={1} required />
            </div>
            <div className="col-span-2">
              <label className="block mb-1">Duración (minutos)</label>
              <input type="number" name="duracionMinutos" value={params.duracionMinutos} onChange={handleParamChange} className="input w-full" min={30} step={15} required />
            </div>
          </div>
          <div className="text-right mt-6">
            <button type="submit" className="btn" disabled={availabilityMutation.isPending}>
              {availabilityMutation.isPending ? 'Buscando...' : 'Buscar Mesas'}
            </button>
          </div>
        </form>
      )}

      {step === 2 && (
        <div>
          <h3 className="font-semibold mb-4">2. Selecciona una Mesa</h3>
          {availabilityMutation.isPending ? <p>Buscando...</p> : availableTables.length > 0 ? (
            <div className="grid grid-cols-3 gap-4">
              {availableTables.map((table) => (
                <button key={table.id} onClick={() => handleSelectTable(table.id)} className="p-4 border rounded-lg text-center hover:bg-gray-100">
                  <p className="font-bold">Mesa {table.numero}</p>
                  <p className="text-sm">Capacidad: {table.capacidad}</p>
                  <p className="text-xs text-gray-500">{table.ubicacion}</p>
                </button>
              ))}
            </div>
          ) : (
            <p>No hay mesas disponibles para los criterios seleccionados.</p>
          )}
          <button onClick={() => setStep(1)} className="link mt-4">Volver</button>
        </div>
      )}

      {step === 3 && (
        <form onSubmit={handleConfirmBooking}>
          <h3 className="font-semibold mb-4">3. Confirma tus Datos</h3>
          <div className="space-y-4">
            <div>
              <label className="block mb-1">Nombre</label>
              <input type="text" name="nombre" value={clientDetails.nombre} onChange={handleClientChange} className="input w-full" required />
            </div>
            <div>
              <label className="block mb-1">Email</label>
              <input type="email" name="email" value={clientDetails.email} onChange={handleClientChange} className="input w-full" required />
            </div>
            <div>
              <label className="block mb-1">Teléfono (Opcional)</label>
              <input type="tel" name="telefono" value={clientDetails.telefono} onChange={handleClientChange} className="input w-full" />
            </div>
          </div>
          <div className="flex justify-between items-center mt-6">
            <button onClick={() => setStep(2)} className="link">Volver</button>
            <button type="submit" className="btn" disabled={bookingMutation.isPending}>
              {bookingMutation.isPending ? 'Confirmando...' : 'Confirmar Reserva'}
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}