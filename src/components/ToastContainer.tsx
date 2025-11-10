import { useToast } from '../state/ToastContext'

const styleByType: Record<string, {bg: string; border: string; icon: string}> = {
  success: { bg: 'bg-green-50', border: 'border-green-200', icon: '✅' },
  error: { bg: 'bg-red-50', border: 'border-red-200', icon: '⛔' },
  info: { bg: 'bg-blue-50', border: 'border-blue-200', icon: 'ℹ️' },
  warning: { bg: 'bg-yellow-50', border: 'border-yellow-200', icon: '⚠️' },
}

export const ToastContainer = () => {
  const { toasts, remove } = useToast()
  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 w-80">
      {toasts.map((t) => (
        <div key={t.id} className={`rounded-lg shadow-md overflow-hidden border ${styleByType[t.type]?.border} ${styleByType[t.type]?.bg} transition-all animate-fade-in`}>
          <div className="px-3 py-2 text-sm flex justify-between items-start gap-3">
            <div className="flex items-start gap-2">
              <span className="text-base leading-5">{styleByType[t.type]?.icon || '🔔'}</span>
              <div>
                {t.title && <div className="font-semibold mb-0.5 text-gray-800">{t.title}</div>}
                <div className="text-gray-700">{t.message}</div>
              </div>
            </div>
            <button className="text-gray-500 hover:text-gray-800" onClick={() => remove(t.id)}>✕</button>
          </div>
        </div>
      ))}
    </div>
  )
}
