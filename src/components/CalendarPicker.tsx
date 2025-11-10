import { addMinutes, format } from 'date-fns'

type Props = {
  value?: string
  onChange: (iso: string) => void
  minHour?: number // inclusive, 0-23
  maxHour?: number // inclusive, 0-23
}

export const CalendarPicker = ({ value, onChange, minHour = 7, maxHour = 22 }: Props) => {
  const date = value ? new Date(value) : new Date()
  const dateStr = format(date, 'yyyy-MM-dd')
  const timeStr = format(date, 'HH:mm')

  const handleDate = (v: string) => {
    const [h, m] = timeStr.split(':').map((n) => parseInt(n, 10))
    const d = new Date(v + 'T00:00:00')
    d.setHours(h, m, 0, 0)
    onChange(d.toISOString())
  }

  const handleTime = (v: string) => {
    const [h, m] = v.split(':').map((n) => parseInt(n, 10))
    const d = new Date(date)
    d.setHours(h, m, 0, 0)
    onChange(d.toISOString())
  }

  const base = new Date(date)
  base.setHours(0, 0, 0, 0)
  const slots: string[] = []
  const totalSlots = 48 // bloques de 30 minutos
  for (let i = 0; i < totalSlots; i++) {
    const slot = addMinutes(base, i * 30)
    const h = slot.getHours()
    const m = slot.getMinutes()
    const within =
      (h > minHour && h < maxHour) ||
      (h === minHour && m >= 0) ||
      (h === maxHour && m === 0)
    if (within) slots.push(format(slot, 'HH:mm'))
  }

  return (
    <div className="grid md:grid-cols-2 gap-3">
      <label className="grid gap-1 text-sm">
        Fecha
        <input type="date" className="input" value={dateStr} onChange={(e) => handleDate(e.target.value)} />
      </label>
      <label className="grid gap-1 text-sm">
        Hora
        <input type="time" className="input" value={timeStr} onChange={(e) => handleTime(e.target.value)} />
      </label>
      <div className="md:col-span-2 grid grid-cols-6 sm:grid-cols-8 md:grid-cols-12 gap-2 max-h-56 overflow-auto border rounded-xl p-3 bg-white">
        {slots.map((t) => {
          const [hh, mm] = t.split(':').map((n) => parseInt(n, 10))
          const slotDate = new Date(date)
          slotDate.setHours(hh, mm, 0, 0)
          const isPast = slotDate.getTime() < Date.now()
          const selected = t === timeStr
          return (
            <button
              type="button"
              key={t}
              disabled={isPast}
              className={`flex items-center justify-center gap-1 text-xs border rounded-2xl px-3 py-1.5 transition ${
                selected ? 'border-indigo-500 bg-gradient-to-r from-indigo-500 via-purple-500 to-sky-500 text-white shadow-md' : 'hover:bg-slate-50'
              } ${isPast ? 'opacity-50 pointer-events-none' : ''}`}
              onClick={() => handleTime(t)}
            >
              <span className="font-semibold">{t}</span>
              {selected && <span className="text-[10px]">✓</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
