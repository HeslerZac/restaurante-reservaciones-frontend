import { useEffect, useMemo, useState } from 'react'
import { StepIndicator } from '../components/StepIndicator'
import { CalendarPicker } from '../components/CalendarPicker'
import { api, authHeader } from '../api/client'
import { useToast } from '../state/ToastContext'
import { useAuth } from '../state/AuthContext'
import { humanizeError } from '../utils/i18n'
import { ClientSearchModal } from '../components/ClientSearchModal'
import { useAppConfig } from '../state/ConfigContext'

type Table = { id: string; numero: number; capacidad: number; ubicacion: string }

const emptyClient = { nombre: '', email: '', telefono: '' }

export function ReserveWizard() {
  const [step, setStep] = useState(1)
  const [fechaHoraInicio, setFechaHoraInicio] = useState<string>(new Date().toISOString())
  const appConfig = useAppConfig()
  const [duracionMinutos, setDuracionMinutos] = useState<number>(appConfig.defaultDurationMinutes || 90)
  const [numeroPersonas, setNumeroPersonas] = useState<number>(2)
  const [disponibles, setDisponibles] = useState<Table[]>([])
  const [tableId, setTableId] = useState<string | null>(null)
  const [cliente, setCliente] = useState(() => ({ ...emptyClient }))
  const [existingClientId, setExistingClientId] = useState<string | null>(null)
  const [lookup, setLookup] = useState('')
  const [openClientSearch, setOpenClientSearch] = useState(false)
  const [clientPoints, setClientPoints] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const { token } = useAuth()
  const { notify } = useToast()

  useEffect(() => {
    setDuracionMinutos(appConfig.defaultDurationMinutes || 90)
  }, [appConfig.defaultDurationMinutes])

  const [startHour, startMinutes] = (appConfig.workingStart || '07:00').split(':').map((v) => parseInt(v, 10))
  const [endHour, endMinutes] = (appConfig.workingEnd || '22:00').split(':').map((v) => parseInt(v, 10))
  const scheduleLabel = `${appConfig.workingStart || '07:00'} - ${appConfig.workingEnd || '22:00'}`
  const selectedStart = new Date(fechaHoraInicio)
  const selectedEnd = new Date(selectedStart.getTime() + duracionMinutos * 60000)
  const dateSummary =
    Number.isNaN(selectedStart.getTime())
      ? ''
      : selectedStart.toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long' })
  const startLabel = Number.isNaN(selectedStart.getTime())
    ? ''
    : selectedStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  const endLabel = Number.isNaN(selectedEnd.getTime())
    ? ''
    : selectedEnd.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

  const isWithinSchedule = (date: Date) => {
    const h = date.getHours()
    const m = date.getMinutes()
    if (h < startHour || h > endHour) return false
    if (h === startHour && m < startMinutes) return false
    if (h === endHour && m > endMinutes) return false
    return true
  }

  const normalizedIso = (value: string) => new Date(value).toISOString()
  const selectedTable = useMemo(
    () => disponibles.find((mesa) => mesa.id === tableId) || null,
    [disponibles, tableId],
  )

  const nextFromStep1 = async () => {
    setLoading(true)
    setError(null)
    try {
      const startDate = new Date(fechaHoraInicio)
      if (!isWithinSchedule(startDate)) {
        setError(`La hora seleccionada está fuera del horario laboral (${scheduleLabel}).`)
        return
      }
      if (startDate.getTime() < Date.now()) {
        setError('Selecciona un horario futuro.')
        return
      }
      const { data } = await api.get('/reservations/availability', {
        params: {
          fechaHoraInicio: normalizedIso(fechaHoraInicio),
          duracionMinutos,
          numeroPersonas,
        },
      })
      setDisponibles(data)
      setTableId(null)
      setStep(2)
      if (!data.length) {
        notify({ type: 'warning', title: 'Sin espacios', message: 'No encontramos mesas libres en ese horario.' })
      }
    } catch (err) {
      setError(humanizeError(err))
    } finally {
      setLoading(false)
    }
  }

  const nextFromStep2 = () => {
    if (!tableId) {
      setError('Selecciona una mesa antes de continuar.')
      return
    }
    setError(null)
    setStep(3)
  }

  const handleClientField = (field: keyof typeof emptyClient, value: string) => {
    setCliente((prev) => ({ ...prev, [field]: value }))
    if (existingClientId) {
      setExistingClientId(null)
      setClientPoints(null)
    }
  }

  const clearClientSelection = () => {
    setExistingClientId(null)
    setCliente({ ...emptyClient })
    setLookup('')
    setClientPoints(null)
  }

  const finish = async () => {
    if (!token) {
      setError('Debes iniciar sesión.')
      return
    }
    if (!tableId) {
      setError('Selecciona una mesa disponible.')
      return
    }
    if (!existingClientId && (!cliente.nombre || !cliente.email || !cliente.telefono)) {
      setError('Completa los datos del cliente.')
      return
    }
    const confirmationEmail = cliente.email
    setLoading(true)
    setError(null)
    try {
      let clientId = existingClientId || undefined
      if (!clientId) {
        const response = await api.post('/clients', cliente, { headers: authHeader(token) })
        clientId = response.data.id
      }
      await api.post(
        '/reservations',
        {
          clientId,
          tableId,
          numeroPersonas,
          fechaHoraInicio: normalizedIso(fechaHoraInicio),
          duracionMinutos,
        },
        { headers: authHeader(token) },
      )
      setStep(1)
      setDisponibles([])
      setTableId(null)
      setCliente({ ...emptyClient })
      setExistingClientId(null)
      setLookup('')
      setClientPoints(null)
      setFechaHoraInicio(new Date().toISOString())
      notify({
        type: 'success',
        title: 'Reserva confirmada',
        message: confirmationEmail
          ? `Reserva confirmada. Se envió un email de confirmación a ${confirmationEmail}.`
          : 'Reserva confirmada. Se notificó al cliente por correo.',
      })
    } catch (err) {
      const message = humanizeError(err)
      setError(message)
      notify({ type: 'error', title: 'Error', message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-indigo-500">Nueva reserva</p>
          <h1 className="text-3xl font-bold text-slate-900">Wizard guiado en 3 pasos</h1>
          <p className="text-sm text-slate-500">Completa esta guía para confirmar la reserva con el cliente.</p>
        </div>
        <span className="text-sm text-slate-500">Horario operativo: {scheduleLabel}</span>
      </div>
      <StepIndicator step={step} labels={['Fecha y hora', 'Selecciona mesa', 'Datos del cliente']} />
      {error && <div className="rounded-md bg-red-50 text-red-600 text-sm px-4 py-2">{error}</div>}

      {step === 1 && (
        <div className="space-y-5 rounded-2xl border border-white/60 bg-gradient-to-br from-white via-slate-50 to-indigo-50/40 p-6 shadow-sm ring-1 ring-white/70">
          <p className="text-sm text-slate-600">
            Define la fecha, hora y duración de la reserva. Solo se muestran horarios dentro de la jornada configurada.
          </p>
          <CalendarPicker
            value={fechaHoraInicio}
            onChange={setFechaHoraInicio}
            minHour={startHour}
            maxHour={endHour}
          />
          <div className="rounded-2xl border border-indigo-100 bg-white/80 px-4 py-3 text-sm text-slate-600 shadow-inner shadow-white/40">
            <div className="text-xs uppercase tracking-[0.25em] text-indigo-400">Resumen rápido</div>
            {dateSummary ? (
              <div className="mt-1 flex flex-wrap gap-3 text-slate-700">
                <span className="font-semibold text-slate-900">{dateSummary}</span>
                <span>· {startLabel} – {endLabel}</span>
                <span>· {numeroPersonas} persona(s)</span>
                <span>· {duracionMinutos} min</span>
              </div>
            ) : (
              <p className="mt-1">Selecciona fecha y hora para ver el resumen.</p>
            )}
          </div>
          <div className="grid md:grid-cols-2 gap-4">
            <label className="grid gap-1 text-sm">
              Personas
              <input
                type="number"
                min={1}
                className="input"
                value={numeroPersonas}
                onChange={(e) => setNumeroPersonas(Number(e.target.value))}
              />
            </label>
            <label className="grid gap-1 text-sm">
              Duración (min)
              <input
                type="number"
                min={30}
                step={15}
                className="input"
                value={duracionMinutos}
                onChange={(e) => setDuracionMinutos(Number(e.target.value))}
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button className="btn" onClick={nextFromStep1} disabled={loading}>
              {loading ? 'Consultando disponibilidad...' : 'Ver disponibilidad'}
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-5 rounded-2xl border border-white/60 bg-gradient-to-br from-white via-slate-50 to-sky-50/40 p-6 shadow-sm ring-1 ring-white/70">
          <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <p className="text-sm text-slate-600">
              Selecciona la mesa ideal según capacidad y ubicación. Las mesas ocupadas no aparecen en la lista.
            </p>
            <button className="btn-outline" onClick={() => setStep(1)}>
              Cambiar horario
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {disponibles.map((mesa) => {
              const selected = mesa.id === tableId
              return (
                <button
                  key={mesa.id}
                  type="button"
                  onClick={() => setTableId(mesa.id)}
                  className={`rounded-3xl border px-5 py-4 text-left transition-all ${
                    selected
                      ? 'border-transparent bg-gradient-to-br from-indigo-500 via-purple-500 to-sky-500 text-white shadow-xl shadow-indigo-500/30'
                      : 'border-slate-200/80 bg-white/90 text-slate-900 shadow hover:border-indigo-200 hover:shadow-lg'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-lg font-semibold">Mesa #{mesa.numero}</p>
                      <p className={`text-sm ${selected ? 'text-white/80' : 'text-slate-500'}`}>
                        Capacidad {mesa.capacidad} personas
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold uppercase ${
                        selected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {selected ? 'Elegida' : 'Disponible'}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    <span
                      className={`rounded-full px-2 py-1 ${
                        selected ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      Ubicación: {mesa.ubicacion || 'General'}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-600">
                      {mesa.capacidad >= numeroPersonas ? 'Capacidad ideal' : 'Capacidad ajustada'}
                    </span>
                  </div>
                </button>
              )
            })}
            {disponibles.length === 0 && (
              <div className="col-span-full text-sm text-slate-500 border border-dashed rounded-xl p-4 text-center">
                No hay mesas disponibles para este horario. Vuelve al paso anterior para probar otro horario.
              </div>
            )}
          </div>
          <div className="flex justify-between">
            <button className="btn-outline" onClick={() => setStep(1)}>
              Atrás
            </button>
            <button className="btn" onClick={nextFromStep2}>
              Siguiente
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5 rounded-2xl border border-slate-100 bg-white/95 p-6 shadow-sm ring-1 ring-white/60">
          <div className="rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-sm text-slate-600">
            <div className="font-semibold text-slate-900">Detalle seleccionado</div>
            <p>
              {selectedTable ? (
                <>
                  Mesa #{selectedTable.numero} · {startLabel} – {endLabel} · {numeroPersonas} persona(s)
                </>
              ) : (
                'Selecciona una mesa para continuar.'
              )}
            </p>
          </div>
          <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
            <label className="flex-1 grid gap-1 text-sm">
              Buscar cliente (email o teléfono)
              <input
                className="input"
                placeholder="cliente@correo.com / 5558888"
                value={lookup}
                onChange={(e) => setLookup(e.target.value)}
              />
            </label>
            <div className="flex gap-3">
              <button className="btn" type="button" onClick={() => setOpenClientSearch(true)}>
                Buscar cliente
              </button>
              {existingClientId && (
                <button type="button" className="btn-outline" onClick={clearClientSelection}>
                  Registrar nuevo
                </button>
              )}
            </div>
          </div>
          {clientPoints !== null && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-100 bg-emerald-50/80 px-4 py-2 text-sm text-emerald-700">
              <span className="text-base">⭐</span>
              <span>
                Puntos acumulados: <span className="font-semibold">{clientPoints}</span>
              </span>
            </div>
          )}
          {existingClientId && (
            <div className="text-sm text-emerald-600 border border-emerald-100 bg-emerald-50 rounded-lg px-4 py-2">
              Cliente frecuente seleccionado. Los datos se bloquean para mantener el registro maestro.
            </div>
          )}
          <div className="grid md:grid-cols-3 gap-4">
            <label className="grid gap-1 text-sm">
              Nombre completo
              <input
                className="input"
                placeholder="Nombre del cliente"
                value={cliente.nombre}
                onChange={(e) => handleClientField('nombre', e.target.value)}
                disabled={Boolean(existingClientId)}
              />
            </label>
            <label className="grid gap-1 text-sm">
              Email
              <input
                className="input"
                placeholder="cliente@correo.com"
                value={cliente.email}
                onChange={(e) => handleClientField('email', e.target.value)}
                disabled={Boolean(existingClientId)}
              />
            </label>
            <label className="grid gap-1 text-sm">
              Teléfono
              <input
                className="input"
                placeholder="555-1234"
                value={cliente.telefono}
                onChange={(e) => handleClientField('telefono', e.target.value)}
                disabled={Boolean(existingClientId)}
              />
            </label>
          </div>
          <div className="flex justify-between">
            <button className="btn-outline" onClick={() => setStep(2)}>
              Atrás
            </button>
            <button className="btn" onClick={finish} disabled={loading}>
              {loading ? 'Registrando...' : existingClientId ? 'Confirmar reserva' : 'Crear cliente y reservar'}
            </button>
          </div>
        </div>
      )}

      <ClientSearchModal
        open={openClientSearch}
        initialQuery={lookup}
        onClose={() => setOpenClientSearch(false)}
        onSelect={(client) => {
          setExistingClientId(client.id)
          setCliente({
            nombre: client.nombre || '',
            email: client.email || '',
            telefono: client.telefono || '',
          })
          setLookup(client.email || client.telefono || '')
          setClientPoints(client.puntos ?? 0)
          notify({
            type: 'info',
            title: 'Cliente frecuente',
            message: `Seleccionaste a ${client.nombre}. Puntos: ${client.puntos ?? 0}`,
          })
        }}
      />
    </div>
  )
}


