// FILE: frontend/src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import Login from './pages/Login'
import Register from './pages/Register'
import Encode from './pages/Encode'
import Decode from './pages/Decode'
import History from './pages/History'
import MetricsDashboard from './pages/MetricsDashboard'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-ink-950">
          <Toaster
            position="top-right"
            toastOptions={{
              style: { background: '#16162a', color: '#e2e8f0', border: '1px solid rgba(56,189,248,0.2)' },
              success: { iconTheme: { primary: '#34d399', secondary: '#0a0a0f' } },
              error:   { iconTheme: { primary: '#fb7185', secondary: '#0a0a0f' } },
            }}
          />
          <Routes>
            <Route path="/login"    element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route element={<ProtectedRoute />}>
              <Route element={<><Navbar /><main className="pt-16"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">{/* outlet */}</div></main></>}>
                {/* Nested protected routes rendered via Outlet in ProtectedRoute */}
              </Route>
              <Route path="/encode"   element={<><Navbar /><main className="pt-16"><div className="max-w-5xl mx-auto px-4 sm:px-6 py-8"><Encode /></div></main></>} />
              <Route path="/decode"   element={<><Navbar /><main className="pt-16"><div className="max-w-5xl mx-auto px-4 sm:px-6 py-8"><Decode /></div></main></>} />
              <Route path="/history"  element={<><Navbar /><main className="pt-16"><div className="max-w-5xl mx-auto px-4 sm:px-6 py-8"><History /></div></main></>} />
              <Route path="/metrics/:jobId?" element={<><Navbar /><main className="pt-16"><div className="max-w-6xl mx-auto px-4 sm:px-6 py-8"><MetricsDashboard /></div></main></>} />
            </Route>
            <Route path="*" element={<Navigate to="/encode" replace />} />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}
