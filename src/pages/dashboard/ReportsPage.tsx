import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import toast from 'react-hot-toast'
import { api, authHeader } from '../../api/client'
import { useAuth } from '../../state/AuthContext'

type OccupationReport = {
  range: { start: string; end: string; days: number }
  metrics: {
    totalConfirmed: number
    reservedHours: number
    availableHours: number
    occupancyPercent: number
  }
  topHours: { hour: string; total: number }[]
  dailyTotals: { date: string; total: number }[]
}

const toISODate = (date: Date) => date.toISOString().split('T')[0]
const startOfMonth = () => {
  const now = new Date()
  return toISODate(new Date(now.getFullYear(), now.getMonth(), 1))
}
const today = () => toISODate(new Date())

export function ReportsPage() {
  const { token } = useAuth()
  const [startDate, setStartDate] = useState(startOfMonth())
  const [endDate, setEndDate] = useState(today())

  const reportMutation = useMutation<OccupationReport, Error, { startDate: string; endDate: string }>({
    mutationFn: (variables) =>
      api
        .get('/reports/occupation', {
          headers: authHeader(token),
          params: variables,
        })
        .then((res) => res.data),
    onError: () => toast.error('No se pudo generar el reporte.'),
  })

  const report = reportMutation.data

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    reportMutation.mutate({ startDate, endDate })
  }

  return (
    <div className="container mx-auto px-4 py-8 space-y-8">
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-blue-500 font-semibold">Inteligencia</p>
          <h1 className="text-4xl font-bold text-gray-800">Reportes de ocupación</h1>
          <p className="text-sm text-gray-500">
            Analiza la demanda por fechas y horarios para optimizar la operación diaria.
          </p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-md border border-slate-100">
        <form onSubmit={handleSubmit} className="flex flex-col gap-4 md:flex-row md:items-end">
          <label className="flex-1 text-sm font-medium text-gray-700">
            Desde
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input mt-1" />
          </label>
          <label className="flex-1 text-sm font-medium text-gray-700">
            Hasta
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input mt-1" />
          </label>
          <button type="submit" className="btn" disabled={reportMutation.isPending}>
            {reportMutation.isPending ? 'Generando...' : 'Generar reporte'}
          </button>
        </form>
      </div>

      {report ? (
        <>
          <div className="grid gap-4 md:grid-cols-3">
            <div className="bg-white rounded-xl p-5 shadow border border-slate-100">
              <p className="text-sm text-gray-500">Reservas confirmadas</p>
              <p className="text-3xl font-semibold text-gray-900">{report.metrics.totalConfirmed}</p>
              <p className="text-xs text-gray-400">
                Rango: {new Date(report.range.start).toLocaleDateString()} -{' '}
                {new Date(report.range.end).toLocaleDateString()}
              </p>
            </div>
            <div className="bg-white rounded-xl p-5 shadow border border-slate-100">
              <p className="text-sm text-gray-500">Porcentaje de ocupación</p>
              <p className="text-3xl font-semibold text-emerald-600">{report.metrics.occupancyPercent}%</p>
              <p className="text-xs text-gray-400">
                Horas reservadas: {report.metrics.reservedHours.toFixed(2)}h
              </p>
            </div>
            <div className="bg-white rounded-xl p-5 shadow border border-slate-100">
              <p className="text-sm text-gray-500">Horas operativas</p>
              <p className="text-3xl font-semibold text-gray-900">{report.metrics.availableHours.toFixed(2)}h</p>
              <p className="text-xs text-gray-400">Incluye {report.range.days} días laborales</p>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <div className="bg-white rounded-xl shadow border border-slate-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-gray-800">Reservas por día</h2>
                  <p className="text-sm text-gray-500">Total diario de reservas confirmadas/finalizadas.</p>
                </div>
              </div>
              {report.dailyTotals.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-gray-400">
                  No hay datos para el rango seleccionado.
                </div>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.dailyTotals}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="date" tickFormatter={(value) => new Date(value).toLocaleDateString()} />
                      <YAxis allowDecimals={false} />
                      <Tooltip formatter={(value: number) => [`${value} reservas`, 'Total']} />
                      <Bar dataKey="total" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl shadow border border-slate-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-lg font-semibold text-gray-800">Horas más demandadas</h2>
                  <p className="text-sm text-gray-500">Top 3 de horarios con mayor cantidad de reservas.</p>
                </div>
              </div>
              {report.topHours.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-gray-400">
                  Sin información suficiente.
                </div>
              ) : (
                <ul className="space-y-3">
                  {report.topHours.map((slot) => (
                    <li key={slot.hour} className="flex items-center justify-between border rounded-lg px-4 py-2">
                      <span className="font-medium text-gray-800">{slot.hour}</span>
                      <span className="text-sm text-gray-500">{slot.total} reservas</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-xl shadow border border-slate-100 p-8 text-center text-gray-400">
          Genera un reporte para visualizar las métricas.
        </div>
      )}
    </div>
  )
}
