// FILE: frontend/src/components/Navbar.jsx
import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Lock, Upload, Download, Clock, BarChart2, LogOut, ShieldCheck, User } from 'lucide-react'
import clsx from 'clsx'
import { useState, useRef, useEffect } from 'react'

const navItems = [
  { to: '/encode',  label: 'Encode',  Icon: Upload },
  { to: '/decode',  label: 'Decode',  Icon: Download },
  { to: '/history', label: 'History', Icon: Clock },
  { to: '/metrics', label: 'Metrics', Icon: BarChart2 },
]

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  const handleLogout = () => { logout(); navigate('/login') }

  useEffect(() => {
    function onClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])

  return (
    <nav className="fixed top-0 inset-x-0 z-50 h-16 glass border-b border-white/5">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-6">

        {/* Logo */}
        <NavLink to="/encode" className="flex items-center gap-2.5 flex-shrink-0">
          <div className="w-8 h-8 rounded-lg bg-cipher-600/20 border border-cipher-500/40 flex items-center justify-center animate-pulse-glow">
            <ShieldCheck size={16} className="text-cipher-400" />
          </div>
          <span className="font-display font-semibold text-white hidden sm:block">StegoVault</span>
        </NavLink>

        {/* Nav links */}
        <div className="flex items-center gap-1">
          {navItems.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to}
              className={({ isActive }) => clsx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-display transition-all duration-200',
                isActive
                  ? 'bg-cipher-600/20 text-cipher-400 border border-cipher-500/30'
                  : 'text-white/50 hover:text-white hover:bg-white/5'
              )}
            >
              <Icon size={14} />
              <span className="hidden sm:block">{label}</span>
            </NavLink>
          ))}
        </div>

        {/* User profile icon + dropdown */}
        <div className="relative" ref={ref}>
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 px-2 py-1 rounded-md hover:bg-white/5 transition-colors"
            aria-haspopup="true"
            aria-expanded={open}
          >
            <div className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center">
              {user?.username ? <span className="text-sm font-mono text-white/80">{user.username.charAt(0).toUpperCase()}</span> : <User size={16} />}
            </div>
          </button>

          {open && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-zinc-900 border border-white/5 rounded-lg shadow-lg p-3 z-50">
              <div className="flex items-center gap-3 px-1">
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center">
                  <User size={18} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-display text-sm text-white truncate">{user?.username || 'User'}</div>
                  <div className="text-xs font-mono text-white/40 break-words whitespace-normal">{user?.email}</div>
                </div>
              </div>

              <div className="mt-3 border-t border-white/5 pt-3">
                <button onClick={handleLogout} className="w-full flex items-center gap-2 text-rose-400 hover:bg-rose-500/6 px-2 py-2 rounded">
                  <LogOut size={14} />
                  <span className="text-sm">Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </nav>
  )
}
