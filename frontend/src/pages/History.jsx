// FILE: frontend/src/pages/History.jsx
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { jobsAPI } from '../api/client'
import { Clock, Download, BarChart2, Upload, ChevronRight, RefreshCcw } from 'lucide-react'
import clsx from 'clsx'
import toast from 'react-hot-toast'

const statusClass = (s) => ({
  COMPLETED: 'badge-success',
  FAILED: 'badge-error',
  PROCESSING: 'badge-pending',
  PENDING: 'badge-info',
}[s] || 'badge-info')

export default function History() {
  const { token } = useAuth()
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try { setJobs(await jobsAPI.list(token)) }
    catch { /* */ }
    finally { setLoading(false) }
  }

  const clearHistory = async () => {
    if (!window.confirm('Clear all history? This cannot be undone.')) return
    setLoading(true)
    try {
      await jobsAPI.clear(token)
      toast.success('History cleared')
      await load()
    } catch (err) {
      console.error('Clear history error:', err)
      toast.error('Failed to clear history')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 text-white/40 font-mono text-xs mb-2">
            <Clock size={12} /><span>OPERATION HISTORY</span>
          </div>
          <h1 className="section-title">Jobs</h1>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={load} className="btn-ghost">
            <RefreshCcw size={14} /> Refresh
          </button>
          <button onClick={clearHistory} className="btn-ghost text-rose-400">
            Clear
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex justify-center py-16">
          <div className="w-8 h-8 border-2 border-cipher-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {!loading && jobs.length === 0 && (
        <div className="card text-center py-16">
          <Clock size={40} className="text-white/15 mx-auto mb-3" />
          <p className="font-display text-white/40">No jobs yet. Try encoding something!</p>
        </div>
      )}

      {!loading && jobs.length > 0 && (
        <div className="space-y-3">
          {jobs.map((job) => (
            <div key={job.id} className="card glass-hover flex items-center gap-4">
              {/* Icon */}
              <div className={clsx(
                'w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0',
                job.job_type === 'ENCODE' ? 'bg-cipher-500/15 border border-cipher-500/30' : 'bg-emerald-500/15 border border-emerald-500/30'
              )}>
                {job.job_type === 'ENCODE'
                  ? <Upload size={16} className="text-cipher-400" />
                  : <Download size={16} className="text-emerald-400" />
                }
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display font-medium text-white text-sm">{job.job_type}</span>
                  <span className={statusClass(job.status)}>{job.status}</span>
                  {job.payload_type && <span className="badge-info">{job.payload_type}</span>}
                </div>
                <p className="text-xs font-mono text-white/30 mt-0.5">
                  {job.id.slice(0, 8)}… · {new Date(job.created_at).toLocaleString()}
                </p>
                {job.error_message && (
                  <p className="text-xs text-rose-400 mt-0.5 truncate">{job.error_message}</p>
                )}
              </div>

              {/* Metrics button */}
              {job.metrics && (
                <Link to={`/metrics/${job.id}`} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display text-cipher-400 hover:bg-cipher-500/10 border border-cipher-500/20 transition-all">
                  <BarChart2 size={12} />
                  <span className="hidden sm:block">Metrics</span>
                </Link>
              )}

              {/* Stego download */}
              {job.artifacts?.find(a => a.artifact_type === 'stego_image') && (
                <button
                  onClick={async (e) => {
                    e.stopPropagation()
                    const artifactId = job.artifacts.find(a => a.artifact_type === 'stego_image').id
                    try {
                      const response = await fetch(`/api/download/${artifactId}`, {
                        method: 'GET',
                        headers: { 
                          'Authorization': `Bearer ${token}`
                        }
                      })
                      
                      if (!response.ok) {
                        throw new Error(`Download failed: ${response.statusText}`)
                      }
                      
                      const blob = await response.blob()
                      const url = URL.createObjectURL(blob)
                      const link = document.createElement('a')
                      link.href = url
                      link.download = 'stego_image.png'
                      document.body.appendChild(link)
                      link.click()
                      link.remove()
                      URL.revokeObjectURL(url)
                      toast.success('Downloaded successfully!')
                    } catch (err) {
                      console.error('Download error:', err)
                      toast.error('Download failed: ' + err.message)
                    }
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-display text-emerald-400 hover:bg-emerald-500/10 border border-emerald-500/20 transition-all cursor-pointer"
                >
                  <Download size={12} />
                  <span className="hidden sm:block">Stego</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
