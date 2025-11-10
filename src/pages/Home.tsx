import { useMemo, useState } from 'react'
import { Calendar, dateFnsLocalizer, type Event } from 'react-big-calendar'
import 'react-big-calendar/lib/css/react-big-calendar.css'
import { format, parse, startOfWeek, getDay } from 'date-fns'
import { es } from 'date-fns/locale/es'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { Modal } from '../components/Modal'
import { BookingModal } from '../components/BookingModal'

// Setup the localizer by providing the moment Object
// to the correct localizer.
const locales = {
  es,
}

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: (date: Date) => startOfWeek(date, { weekStartsOn: 1 }),
  getDay,
  locales,
})

type Reservation = {
  id: string
  numeroPersonas: number
  fechaHoraInicio: string
  duracionMinutos: number
  estado: string
  client: {
    nombre: string
  }
  table: {
    numero: number
  } | null
}

export function Home() {
  const queryClient = useQueryClient()
  const [selected, setSelected] = useState<Reservation | null>(null)
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false)

  const { data: reservations, isLoading } = useQuery<Reservation[]>({
    queryKey: ['reservations'],
    queryFn: async () => (await api.get('/reservations')).data,
  })

  const events: Event[] = useMemo(() => {
    if (!reservations) return []
    return reservations.map((r) => ({
      title: `${r.client.nombre} (${r.numeroPersonas}p) - Mesa ${
        r.table?.numero ?? 'N/A'
      }`,
      start: new Date(r.fechaHoraInicio),
      end: new Date(
        new Date(r.fechaHoraInicio).getTime() + r.duracionMinutos * 60000
      ),
      resource: r, // Full reservation object
    }))
  }, [reservations])

  const eventStyleGetter = (event: Event) => {
    const reservation = event.resource as Reservation
    let backgroundColor = '#3174ad' // Default blue
    if (reservation.estado === 'CONFIRMED') {
      backgroundColor = '#4caf50' // Green
    } else if (reservation.estado === 'PENDING') {
      backgroundColor = '#ff9800' // Orange
    } else if (reservation.estado === 'CANCELLED') {
      backgroundColor = '#f44336' // Red
    }
    return { style: { backgroundColor } }
  }

  const handleBookingSuccess = () => {
    queryClient.invalidateQueries({ queryKey: ['reservations'] })
  }

  return (
    <div className="bg-gray-100 min-h-screen">
      <div className="container mx-auto p-8">
        <div className="text-center mb-6">
          <h1 className="text-4xl font-bold text-gray-800">
            Calendario de Reservas
          </h1>
          <p className="text-lg text-gray-600 mt-2">
            Visualiza todas las reservas y su estado de un vistazo.
          </p>
        </div>

        <div className="flex justify-end mb-6">
          <button
            onClick={() => setIsBookingModalOpen(true)}
            className="bg-green-500 hover:bg-green-600 text-white font-bold py-2 px-6 rounded-lg shadow-lg transition duration-300"
          >
            Crear Reserva
          </button>
        </div>

        <div className="bg-white p-6 rounded-lg shadow-md">
          {isLoading ? (
            <p>Cargando calendario...</p>
          ) : (
            <Calendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              style={{ height: 600 }}
              culture="es"
              messages={{
                next: 'Siguiente',
                previous: 'Anterior',
                today: 'Hoy',
                month: 'Mes',
                week: 'Semana',
                day: 'Día',
                agenda: 'Agenda',
                date: 'Fecha',
                time: 'Hora',
                event: 'Evento',
              }}
              onSelectEvent={(event) => setSelected(event.resource as Reservation)}
              eventPropGetter={eventStyleGetter}
            />
          )}
        </div>
      </div>
      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title="Detalle de la Reserva"
      >
        {selected && (
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold text-lg text-gray-800">
                {selected.client.nombre}
              </h3>
              <p className="text-gray-600">
                Mesa: <strong>{selected.table?.numero ?? 'Sin asignar'}</strong>
              </p>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <p className="text-gray-500">
                <span className="font-semibold">Personas:</span>{' '}
                {selected.numeroPersonas}
              </p>
              <p className="text-gray-500">
                <span className="font-semibold">Estado:</span> {selected.estado}
              </p>
              <p className="text-gray-500 col-span-2">
                <span className="font-semibold">Inicio:</span>{' '}
                {new Date(selected.fechaHoraInicio).toLocaleString()}
              </p>
              <p className="text-gray-500 col-span-2">
                <span className="font-semibold">Duración:</span>{' '}
                {selected.duracionMinutos} minutos
              </p>
            </div>
            <div className="text-right mt-4">
              <button
                onClick={() => setSelected(null)}
                className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-4 rounded-lg transition duration-300"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </Modal>
      <BookingModal
        open={isBookingModalOpen}
        onClose={() => setIsBookingModalOpen(false)}
        onSuccess={handleBookingSuccess}
      />
    </div>
  )
}
