// FILE: frontend/src/pages/Register.jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { getApiErrorMessage } from '../api/errorMessage'
import toast from 'react-hot-toast'
import { ShieldCheck } from 'lucide-react'

export default function Register() {
  const [form, setForm] = useState({ username: '', email: '', password: '', confirm: '' })
  const [loading, setLoading] = useState(false)
  const { register } = useAuth()
  const navigate = useNavigate()

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirm) { toast.error('Passwords do not match'); return }
    setLoading(true)
    try {
      await register(form.username, form.email, form.password)
      toast.success('Account created! Please sign in.')
      navigate('/login')
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Registration failed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-ink-950 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-cipher-600/8 rounded-full blur-3xl" />
      </div>
      <div className="w-full max-w-sm animate-slide-up relative z-10">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-cipher-600/20 border border-cipher-500/40 mb-4 animate-pulse-glow">
            <ShieldCheck size={28} className="text-cipher-400" />
          </div>
          <h1 className="font-display font-bold text-3xl text-white">StegoVault</h1>
          <p className="text-sm text-white/40 mt-1 font-mono">Create your vault</p>
        </div>
        <div className="card">
          <h2 className="font-display text-xl font-semibold text-white mb-6">Create account</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { k: 'username', lbl: 'Username', type: 'text', ph: 'alice' },
              { k: 'email',    lbl: 'Email',    type: 'email', ph: 'alice@example.com' },
              { k: 'password', lbl: 'Password', type: 'password', ph: '••••••••' },
              { k: 'confirm',  lbl: 'Confirm password', type: 'password', ph: '••••••••' },
            ].map(({ k, lbl, type, ph }) => (
              <div key={k}>
                <label className="label">{lbl}</label>
                <input className="input-field" type={type} placeholder={ph} value={form[k]} onChange={set(k)} required />
              </div>
            ))}
            <button type="submit" className="btn-primary w-full justify-center" disabled={loading}>
              {loading
                ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Creating…</>
                : 'Create account'
              }
            </button>
          </form>
          <p className="text-center text-sm text-white/40 mt-4">
            Already have an account?{' '}
            <Link to="/login" className="text-cipher-400 hover:text-cipher-300 font-medium">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
