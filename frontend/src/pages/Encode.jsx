// FILE: frontend/src/pages/Encode.jsx
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { encodeAPI, downloadURL } from '../api/client'
import { getApiErrorMessage } from '../api/errorMessage'
import FileDropzone from '../components/FileDropzone'
import toast from 'react-hot-toast'
import { Upload, Lock, FileText, File, Download, ChevronRight, AlertTriangle, CheckCircle2 } from 'lucide-react'
import clsx from 'clsx'

export default function Encode() {
  const { token } = useAuth()
  const [coverImage, setCoverImage] = useState(null)
  const [inputType, setInputType] = useState('text')   // 'text' | 'file'
  const [secretText, setSecretText] = useState('')
  const [secretFile, setSecretFile] = useState(null)
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)

  const isJpeg = coverImage && (coverImage.type === 'image/jpeg' || coverImage.name?.endsWith('.jpg'))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!coverImage) { toast.error('Please upload a cover image'); return }
    if (inputType === 'text' && !secretText.trim()) { toast.error('Enter the secret text'); return }
    if (inputType === 'file' && !secretFile) { toast.error('Select a secret file'); return }
    if (!password) { toast.error('Enter a password'); return }

    setLoading(true)
    setResult(null)
    try {
      const data = await encodeAPI.encode(token, {
        coverImage,
        password,
        secretText: inputType === 'text' ? secretText : undefined,
        secretFile: inputType === 'file' ? secretFile : undefined,
      })
      setResult(data)
      toast.success('Encoded successfully!')
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Encoding failed'))
    } finally {
      setLoading(false)
    }
  }

  const metrics = result?.job?.metrics

  return (
    <div className="animate-fade-in">
      {/* Page header */}
      <div className="mb-8">
        <div className="flex items-center gap-2 text-cipher-400 font-mono text-xs mb-2">
          <Lock size={12} />
          <span>ENCRYPT + EMBED</span>
        </div>
        <h1 className="section-title">Encode Secret</h1>
        <p className="text-white/40 text-sm mt-1">Hide encrypted text or a file inside a cover image using LSB steganography and AES-256-GCM.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Cover image */}
          <div className="card">
            <label className="label">Cover Image</label>
            <FileDropzone
              file={coverImage}
              onFile={setCoverImage}
              accept={{ 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'] }}
              label="Drop PNG or JPEG here"
              hint="PNG is strongly recommended (lossless)"
            />
            {isJpeg && (
              <div className="mt-2 flex items-start gap-2 p-2.5 rounded-lg bg-amber-400/10 border border-amber-400/20">
                <AlertTriangle size={14} className="text-amber-400 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-amber-400">JPEG compression can damage hidden data. Use PNG for reliable results.</p>
              </div>
            )}
          </div>

          {/* Input type selector */}
          <div className="card">
            <label className="label">Secret Input Type</label>
            <div className="flex gap-2 mb-4">
              {[{ v: 'text', label: 'Text', Icon: FileText }, { v: 'file', label: 'File', Icon: File }].map(({ v, label, Icon }) => (
                <button
                  key={v} type="button"
                  onClick={() => setInputType(v)}
                  className={clsx(
                    'flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-display transition-all',
                    inputType === v
                      ? 'bg-cipher-600/20 border-cipher-500/50 text-cipher-400'
                      : 'border-white/10 text-white/40 hover:border-white/20 hover:text-white/60'
                  )}
                >
                  <Icon size={14} />{label}
                </button>
              ))}
            </div>

            {inputType === 'text' ? (
              <textarea
                className="input-field resize-none h-28"
                placeholder="Type your secret message here…"
                value={secretText}
                onChange={e => setSecretText(e.target.value)}
              />
            ) : (
              <FileDropzone
                file={secretFile}
                onFile={setSecretFile}
                label="Drop any file (max 200 KB)"
                hint="Supported: any file type up to 200 KB"
              />
            )}
          </div>

          {/* Password */}
          <div className="card">
            <label className="label">Encryption Password</label>
            <input
              className="input-field font-mono"
              type="password"
              placeholder="Strong password for AES-256 encryption"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <p className="text-xs text-white/30 mt-1.5 font-mono">AES-256-GCM · PBKDF2-HMAC-SHA256 · 310K iterations</p>
          </div>

          <button type="submit" className="btn-primary w-full justify-center py-3 text-base" disabled={loading}>
            {loading
              ? <><span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Processing…</>
              : <><Lock size={16} /> Encrypt & Embed</>
            }
          </button>
        </form>

        {/* Result panel */}
        <div className="space-y-5">
          {!result && !loading && (
            <div className="card h-64 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-white/3 border border-white/8 flex items-center justify-center">
                <Upload size={28} className="text-white/20" />
              </div>
              <div>
                <p className="text-white/30 font-display text-sm">Result will appear here</p>
                <p className="text-white/20 text-xs mt-1">Stego image ready for download after encoding</p>
              </div>
            </div>
          )}

          {result && (
            <>
              {/* Success */}
              <div className="card border border-emerald-500/20 bg-emerald-500/5">
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle2 size={18} className="text-emerald-400" />
                  <span className="font-display font-semibold text-emerald-400">Encoding Complete</span>
                  <span className="badge-success ml-auto">{result.job.status}</span>
                </div>

                <button
                  onClick={async () => {
                    try {
                      const response = await fetch(`/api/download/${result.stego_artifact_id}`, {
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
                  className="btn-primary w-full justify-center"
                >
                  <Download size={16} /> Download Stego Image
                </button>

                {result.message && result.message !== 'Encoding successful' && (
                  <div className="mt-3 flex items-start gap-2 p-2.5 rounded-lg bg-amber-400/10 border border-amber-400/20">
                    <AlertTriangle size={14} className="text-amber-400 mt-0.5" />
                    <p className="text-xs text-amber-400">{result.message}</p>
                  </div>
                )}
              </div>

              {/* Metrics summary */}
              {metrics && (
                <div className="card">
                  <h3 className="font-display font-semibold text-white mb-4">Quality Metrics</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: 'PSNR', value: `${metrics.psnr?.toFixed(2)} dB`, note: '> 30 dB = imperceptible' },
                      { label: 'MSE',  value: metrics.mse?.toFixed(4), note: 'Lower is better' },
                      { label: 'Payload', value: `${(metrics.payload_bytes/1024).toFixed(2)} KB`, note: 'Data embedded' },
                      { label: 'Capacity', value: `${(metrics.capacity_bytes/1024).toFixed(1)} KB`, note: 'Image can hold' },
                    ].map(({ label, value, note }) => (
                      <div key={label} className="bg-ink-800/60 rounded-lg p-3 border border-white/5">
                        <p className="text-xs text-white/40 font-mono uppercase">{label}</p>
                        <p className="text-lg font-mono font-semibold text-cipher-400 mt-0.5">{value}</p>
                        <p className="text-xs text-white/30 mt-0.5">{note}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3">
                    <div className="flex justify-between text-xs font-mono mb-1">
                      <span className="text-white/40">Embed ratio</span>
                      <span className="text-cipher-400">{(metrics.embed_ratio * 100).toFixed(2)}%</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cipher-600 to-emerald-500 transition-all duration-700"
                        style={{ width: `${Math.min(metrics.embed_ratio * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
