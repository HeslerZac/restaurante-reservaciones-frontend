import { Route, Routes } from 'react-router-dom'
import { TablesPage } from './dashboard/TablesPage'
import { ClientsPage } from './dashboard/ClientsPage'
import { ReservationsPage } from './dashboard/ReservationsPage'
import { ReportsPage } from './dashboard/ReportsPage'
import { CalendarPage } from './dashboard/CalendarPage'
import { SettingsPage } from './dashboard/SettingsPage'
import { ReserveWizard } from './ReserveWizard'
import { DashboardLayout } from '../layouts/DashboardLayout'

export function Dashboard() {
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        <Route index element={<ReservationsPage />} />
        <Route path="reservas" element={<ReservationsPage />} />
        <Route path="mesas" element={<TablesPage />} />
        <Route path="clientes" element={<ClientsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="calendario" element={<CalendarPage />} />
        <Route path="ajustes" element={<SettingsPage />} />
        <Route path="hacer-reserva" element={<ReserveWizard />} />
      </Route>
    </Routes>
  )
}
