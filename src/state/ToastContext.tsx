import React, { createContext, useCallback, useContext, useMemo, useState } from 'react'

export type ToastType = 'success' | 'error' | 'info' | 'warning'
export type Toast = { id: number; type: ToastType; title?: string; message: string; duration?: number }

type ToastContextType = {
  notify: (toast: Omit<Toast, 'id'>) => void
  remove: (id: number) => void
  toasts: Toast[]
}

const ToastContext = createContext<ToastContextType | undefined>(undefined)

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([])

  const remove = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const defaultTitle: Record<ToastType, string> = {
    success: 'Listo',
    error: 'Ups…',
    info: 'Aviso',
    warning: 'Atención',
  }

  const notify = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    const title = toast.title ?? defaultTitle[toast.type]
    const item: Toast = { id, duration: 4000, ...toast, title }
    setToasts((prev) => [...prev, item])
    const dur = item.duration ?? 4000
    if (dur > 0) setTimeout(() => remove(id), dur)
  }, [remove])

  const value = useMemo(() => ({ notify, remove, toasts }), [notify, remove, toasts])

  return (
    <ToastContext.Provider value={value}>
      {children}
    </ToastContext.Provider>
  )
}

export const useToast = () => {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
