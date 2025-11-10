import { Outlet, useLocation } from 'react-router-dom'
import { Header } from '../components/Header'

export const PublicLayout = () => {
  const location = useLocation()
  const isLoginRoute = location.pathname === '/login' || location.pathname === '/'

  return (
    <div
      className={
        isLoginRoute
          ? 'min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-slate-100'
          : 'min-h-screen flex flex-col bg-slate-100'
      }
    >
      {!isLoginRoute && <Header />}
      <main className={isLoginRoute ? 'w-full flex justify-center py-12 px-4' : 'flex-1 p-6'}>
        <Outlet />
      </main>
    </div>
  )
}
