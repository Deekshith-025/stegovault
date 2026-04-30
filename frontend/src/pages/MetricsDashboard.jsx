// FILE: frontend/src/pages/MetricsDashboard.jsx
import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { jobsAPI } from '../api/client'
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend, CartesianGrid
} from 'recharts'
import { BarChart2, ArrowLeft, Activity, Layers, Info } from 'lucide-react'

function MetricCard({ label, value, sub, color = 'text-cipher-400' }) {
  return (
    <div className="bg-ink-800/60 rounded-xl p-4 border border-white/5">
      <p className="text-xs font-mono text-white/40 uppercase tracking-wider">{label}</p>
      <p className={`text-2xl font-mono font-bold mt-1 ${color}`}>{value ?? '—'}</p>
      {sub && <p className="text-xs text-white/30 mt-0.5">{sub}</p>}
    </div>
  )
}

function HistogramChart({ title, data, color }) {
  if (!data) return null
  const chartData = data.labels.map((l, i) => ({
    px: l,
    R: data.r[i],
    G: data.g[i],
    B: data.b[i],
  }))
  const sampled = chartData.filter((_, i) => i % 4 === 0) // downsample for perf

  return (
    <div className="card">
      <h3 className="font-display font-semibold text-white mb-4 flex items-center gap-2">
        <Activity size={16} className={color === 'original' ? 'text-cipher-400' : 'text-emerald-400'} />
        {title}
      </h3>
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={sampled} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
          <XAxis dataKey="px" tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.3)' }} />
          <YAxis tick={{ fontSize: 10, fill: 'rgba(255,255,255,0.3)' }} />
          <Tooltip
            contentStyle={{ background: '#16162a', border: '1px solid rgba(56,189,248,0.2)', borderRadius: 8, fontSize: 12 }}
            labelStyle={{ color: 'rgba(255,255,255,0.6)' }}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar dataKey="R" fill="#fb7185" opacity={0.8} />
          <Bar dataKey="G" fill="#34d399" opacity={0.8} />
          <Bar dataKey="B" fill="#38bdf8" opacity={0.8} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function MetricsDashboard() {
  const { token } = useAuth()
  const { jobId } = useParams()
  const [jobs, setJobs] = useState([])
  const [selectedJob, setSelectedJob] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    jobsAPI.list(token).then(data => {
      const withMetrics = data.filter(j => j.metrics)
      setJobs(withMetrics)
      if (jobId) {
        setSelectedJob(withMetrics.find(j => j.id === jobId) || withMetrics[0] || null)
      } else {
        setSelectedJob(withMetrics[0] || null)
      }
    }).finally(() => setLoading(false))
  }, [jobId])

  const m = selectedJob?.metrics

  if (loading) {
    return <div className="flex justify-center py-16"><div className="w-8 h-8 border-2 border-cipher-500 border-t-transparent rounded-full animate-spin" /></div>
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <div className="flex items-center gap-2 text-white/40 font-mono text-xs mb-2">
          <BarChart2 size={12} /><span>ANALYSIS DASHBOARD</span>
        </div>
        <h1 className="section-title">Metrics Dashboard</h1>
        <p className="text-white/40 text-sm mt-1">PSNR, MSE, capacity, and histogram analysis for encode operations.</p>
      </div>

      {jobs.length === 0 && (
        <div className="card text-center py-16">
          <BarChart2 size={40} className="text-white/15 mx-auto mb-3" />
          <p className="text-white/40">No metrics yet. Encode an image first.</p>
        </div>
      )}

      {jobs.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Job selector */}
          <div className="lg:col-span-1 space-y-2">
            <p className="label">Select Job</p>
            {jobs.map(j => (
              <button
                key={j.id}
                onClick={() => setSelectedJob(j)}
                className={`w-full text-left p-3 rounded-xl border transition-all text-xs font-mono ${
                  selectedJob?.id === j.id
                    ? 'border-cipher-500/50 bg-cipher-500/10 text-cipher-400'
                    : 'border-white/8 bg-ink-800/30 text-white/40 hover:border-white/20'
                }`}
              >
                <div className="font-semibold">{j.job_type} · {j.id.slice(0, 8)}…</div>
                <div className="text-white/30 mt-0.5">{new Date(j.created_at).toLocaleDateString()}</div>
              </button>
            ))}
          </div>

          {/* Metrics panel */}
          <div className="lg:col-span-3 space-y-5">
            {m && (
              <>
                {/* KPI Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <MetricCard
                    label="PSNR"
                    value={`${m.psnr?.toFixed(2)} dB`}
                    sub={m.psnr > 40 ? '✓ Excellent quality' : m.psnr > 30 ? '~ Acceptable' : '⚠ Visible changes'}
                    color={m.psnr > 40 ? 'text-emerald-400' : m.psnr > 30 ? 'text-amber-400' : 'text-rose-400'}
                  />
                  <MetricCard
                    label="MSE"
                    value={m.mse?.toFixed(4)}
                    sub="Lower = better fidelity"
                    color="text-cipher-400"
                  />
                  <MetricCard
                    label="Payload"
                    value={`${(m.payload_bytes / 1024).toFixed(2)} KB`}
                    sub="Bytes embedded"
                  />
                  <MetricCard
                    label="Capacity"
                    value={`${(m.capacity_bytes / 1024).toFixed(1)} KB`}
                    sub={`${(m.embed_ratio * 100).toFixed(2)}% used`}
                    color="text-white/70"
                  />
                </div>

                {/* Embed ratio bar */}
                <div className="card">
                  <div className="flex items-center justify-between mb-3">
                    <span className="font-display text-sm text-white">Embedding Ratio</span>
                    <span className="font-mono text-sm text-cipher-400">{(m.embed_ratio * 100).toFixed(3)}%</span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-white/8 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cipher-600 to-emerald-500 transition-all duration-1000"
                      style={{ width: `${Math.min(m.embed_ratio * 100, 100)}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs font-mono text-white/30 mt-1.5">
                    <span>0%</span>
                    <span>Image dimensions: {m.image_width} × {m.image_height}px</span>
                    <span>100%</span>
                  </div>
                </div>

                {/* Info callout */}
                <div className="flex items-start gap-3 p-4 rounded-xl bg-cipher-500/8 border border-cipher-500/20">
                  <Info size={16} className="text-cipher-400 mt-0.5 flex-shrink-0" />
                  <div className="text-xs text-white/50 leading-relaxed">
                    <strong className="text-cipher-400 font-mono">PSNR</strong> measures perceptual similarity between original and stego images.
                    Values above <strong className="text-white/70">40 dB</strong> indicate imperceptible changes (LSB embedding typically yields 50–60 dB).
                    <strong className="text-cipher-400 font-mono ml-1">MSE</strong> is the pixel-level mean squared error — ideally &lt;0.1 for good concealment.
                  </div>
                </div>

                {/* Histograms */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <HistogramChart title="Original Image Histogram" data={m.histogram_original} color="original" />
                  <HistogramChart title="Stego Image Histogram" data={m.histogram_stego} color="stego" />
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
