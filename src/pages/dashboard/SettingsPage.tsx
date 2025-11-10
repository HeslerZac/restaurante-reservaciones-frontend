import { useEffect, useState } from 'react'
import { api, authHeader } from '../../api/client'
import { useAuth } from '../../state/AuthContext'
import { useToast } from '../../state/ToastContext'
import { useAppConfig } from '../../state/ConfigContext'

export function SettingsPage() {
  const { token } = useAuth()
  const { notify } = useToast()
  const appConfig = useAppConfig()
  const [workingStart, setWorkingStart] = useState(appConfig.workingStart)
  const [workingEnd, setWorkingEnd] = useState(appConfig.workingEnd)
  const [defaultDurationMinutes, setDefaultDurationMinutes] = useState(appConfig.defaultDurationMinutes)

  useEffect(() => {
    setWorkingStart(appConfig.workingStart)
    setWorkingEnd(appConfig.workingEnd)
    setDefaultDurationMinutes(appConfig.defaultDurationMinutes)
  }, [appConfig])

  const onSave = async () => {
    try {
      await api.patch('/config', { workingStart, workingEnd, defaultDurationMinutes }, { headers: authHeader(token || undefined) })
      notify({ type: 'success', title: 'Guardado', message: 'Ajustes actualizados.' })
    } catch (e: any) {
      notify({ type: 'error', message: 'No se pudieron guardar los ajustes.' })
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Ajustes</h1>
      <div className="bg-white p-4 rounded shadow grid gap-3 max-w-xl">
        <label className="grid gap-1 text-sm">
          <span>Inicio de jornada (HH:mm)</span>
          <input className="input" type="time" value={workingStart} onChange={(e)=>setWorkingStart(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm">
          <span>Fin de jornada (HH:mm)</span>
          <input className="input" type="time" value={workingEnd} onChange={(e)=>setWorkingEnd(e.target.value)} />
        </label>
        <label className="grid gap-1 text-sm">
          <span>Duración por defecto (min)</span>
          <input className="input" type="number" min={15} step={15} value={defaultDurationMinutes} onChange={(e)=>setDefaultDurationMinutes(parseInt(e.target.value))} />
        </label>
        <div className="flex justify-end">
          <button className="btn" onClick={onSave}>Guardar</button>
        </div>
      </div>
    </div>
  )
}

