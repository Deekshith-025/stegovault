// FILE: frontend/src/components/ProtectedRoute.jsx
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute() {
  const { user, loading, token } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ink-950">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-cipher-500 border-t-transparent rounded-full animate-spin" />
          <span className="font-mono text-sm text-white/40">Authenticating…</span>
        </div>
      </div>
    )
  }

  if (!user || !token) return <Navigate to="/login" replace />
  return <Outlet />
}
