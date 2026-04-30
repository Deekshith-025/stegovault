// FILE: frontend/src/pages/Decode.jsx
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { decodeAPI, downloadURL } from '../api/client'
import { getApiErrorMessage } from '../api/errorMessage'
import FileDropzone from '../components/FileDropzone'
import toast from 'react-hot-toast'
import { Unlock, Download, Copy, CheckCircle2, File } from 'lucide-react'

export default function Decode() {
  const { token } = useAuth()
  const [stegoImage, setStegoImage] = useState(null)
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [copied, setCopied] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!stegoImage) { toast.error('Upload a stego image'); return }
    if (!password)   { toast.error('Enter the password'); return }

    setLoading(true)
    setResult(null)
    try {
      const data = await decodeAPI.decode(token, { stegoImage, password })
      setResult(data)
      toast.success('Decoded successfully!')
    } catch (err) {
      toast.error(getApiErrorMessage(err, 'Decoding failed — wrong password or corrupted image?'))
    } finally {
      setLoading(false)
    }
  }

  const copyText = () => {
    if (!result?.recovered_text) return
    navigator.clipboard.writeText(result.recovered_text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('Copied to clipboard')
  }

  return (
    <div className="animate-fade-in">
      <div className="mb-8">
        <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs mb-2">
          <Unlock size={12} />
          <span>EXTRACT + DECRYPT</span>
        </div>
        <h1 className="section-title">Decode Secret</h1>
        <p className="text-white/40 text-sm mt-1">Extract and decrypt the hidden message or file from a stego image.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="card">
            <label className="label">Stego Image</label>
            <FileDropzone
              file={stegoImage}
              onFile={setStegoImage}
              accept={{ 'image/png': ['.png'], 'image/jpeg': ['.jpg', '.jpeg'] }}
              label="Drop the stego image here"
              hint="The image containing the hidden payload"
            />
          </div>

          <div className="card">
            <label className="label">Decryption Password</label>
            <input
              className="input-field font-mono"
              type="password"
              placeholder="Same password used during encoding"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="btn-primary w-full justify-center py-3 text-base" disabled={loading}>
            {loading
              ? <><span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Decrypting…</>
              : <><Unlock size={16} /> Extract & Decrypt</>
            }
          </button>
        </form>

        <div>
          {!result && !loading && (
            <div className="card h-64 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-white/3 border border-white/8 flex items-center justify-center">
                <Unlock size={28} className="text-white/20" />
              </div>
              <p className="text-white/30 font-display text-sm">Recovered payload appears here</p>
            </div>
          )}

          {result && (
            <div className="card border border-emerald-500/20 bg-emerald-500/5 animate-slide-up">
              <div className="flex items-center gap-2 mb-4">
                <CheckCircle2 size={18} className="text-emerald-400" />
                <span className="font-display font-semibold text-emerald-400">Payload Recovered</span>
                <span className="badge-success ml-auto">{result.payload_type}</span>
              </div>

              {result.payload_type === 'TEXT' && result.recovered_text && (
                <>
                  <div className="relative">
                    <pre className="font-mono text-sm text-white/80 bg-ink-900/60 rounded-lg p-4 border border-white/8 overflow-auto max-h-60 whitespace-pre-wrap break-words">
                      {result.recovered_text}
                    </pre>
                  </div>
                  <button onClick={copyText} className="btn-ghost mt-3 w-full justify-center">
                    {copied ? <CheckCircle2 size={15} className="text-emerald-400" /> : <Copy size={15} />}
                    {copied ? 'Copied!' : 'Copy Text'}
                  </button>
                </>
              )}

              {result.payload_type === 'FILE' && result.extracted_artifact_id && (
                <div className="flex flex-col items-center gap-3 py-4">
                  <div className="w-14 h-14 rounded-2xl bg-cipher-500/10 border border-cipher-500/30 flex items-center justify-center">
                    <File size={24} className="text-cipher-400" />
                  </div>
                  <p className="font-mono text-sm text-white/60">{result.job.original_filename || 'extracted_file'}</p>
                  <button
                    onClick={async () => {
                      try {
                        const response = await fetch(`/api/download/${result.extracted_artifact_id}`, {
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
                        link.download = result.job.original_filename || 'extracted_file'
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
                    className="btn-primary"
                  >
                    <Download size={16} /> Download File
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
