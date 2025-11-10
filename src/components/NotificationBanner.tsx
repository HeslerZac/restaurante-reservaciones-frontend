import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, authHeader } from '../api/client'
import { useAuth } from '../state/AuthContext'

export const NotificationBanner = ({ intervalMs = 30000 }: { intervalMs?: number }) => {
  const { token } = useAuth()
  const lastCount = useRef<number>(0)
  const [diff, setDiff] = useState(0)

  const todayRange = () => {
    const from = new Date()
    from.setHours(0, 0, 0, 0)
    const to = new Date()
    to.setHours(23, 59, 59, 999)
    return { from: from.toISOString(), to: to.toISOString() }
  }

  const { data } = useQuery({
    queryKey: ['reservations', 'banner'],
    queryFn: async () => {
      const { from, to } = todayRange()
      const res = await api.get('/reservations', { headers: authHeader(token), params: { from, to } })
      return res.data as any[]
    },
    refetchInterval: intervalMs,
  })

  useEffect(() => {
    if (!data) return
    if (lastCount.current === 0) {
      lastCount.current = data.length
      setDiff(0)
      return
    }
    if (data.length > lastCount.current) {
      const diff = data.length - lastCount.current
      const previousTitle = document.title
      document.title = `(${diff}) nuevas reservas · ${previousTitle}`
      const timeout = setTimeout(() => {
        document.title = previousTitle
      }, 3000)
      setDiff(diff)
      lastCount.current = data.length
      return () => clearTimeout(timeout)
    }
    lastCount.current = data.length
    setDiff(0)
  }, [data])

  useEffect(() => {
    if (diff <= 0) return
    const timer = setTimeout(() => setDiff(0), 6000)
    return () => clearTimeout(timer)
  }, [diff])

  if (!data) return null
  if (diff <= 0) return null

  return (
    <div className="mb-3 rounded-lg border border-blue-200 bg-blue-50 text-blue-900 px-4 py-2 text-sm">
      Hay {diff} nueva(s) reserva(s) registradas hoy. Refresca la tabla para verlas.
    </div>
  )
}
