import { Route, Routes, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { ProtectedRoute } from './components/ProtectedRoute'
import { Login } from './pages/Login'
// import { Home } from './pages/Home'
import { Dashboard } from './pages/Dashboard'
import { PublicLayout } from './layouts/PublicLayout'
import { SocketProvider } from './state/SocketContext'
import './index.css'

export default function App() {
  return (
    <SocketProvider>
      <Toaster position="top-right" reverseOrder={false} />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Login />} />
          <Route path="/login" element={<Login />} />
          <Route path="/reserva" element={<Navigate to="/dashboard/hacer-reserva" replace />} />
        </Route>
        <Route
          path="/dashboard/*"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </SocketProvider>
  )
}
