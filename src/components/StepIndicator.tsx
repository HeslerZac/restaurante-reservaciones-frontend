type Props = { step: number; labels: string[] }

export const StepIndicator = ({ step, labels }: Props) => {
  return (
    <ol className="flex flex-wrap items-center gap-4 text-sm">
      {labels.map((label, i) => {
        const idx = i + 1
        const active = idx === step
        const done = idx < step
        return (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                done ? 'bg-emerald-500 text-white' : active ? 'bg-blue-600 text-white shadow' : 'bg-slate-200 text-slate-500'
              }`}
            >
              {idx}
            </span>
            <span className={active ? 'font-semibold text-slate-900' : 'text-slate-500'}>{label}</span>
          </li>
        )
      })}
    </ol>
  )
}
