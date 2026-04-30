// FILE: frontend/src/components/FileDropzone.jsx
import { useDropzone } from 'react-dropzone'
import { UploadCloud, X, FileImage, File } from 'lucide-react'
import clsx from 'clsx'

export default function FileDropzone({
  onFile,
  file,
  accept,
  label = 'Drop file here or click to browse',
  hint = '',
  className = '',
}) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files) => files[0] && onFile(files[0]),
    accept: accept,
    multiple: false,
  })

  const isImage = file && file.type?.startsWith('image/')

  return (
    <div
      {...getRootProps()}
      className={clsx(
        'relative rounded-xl border-2 border-dashed transition-all duration-200 cursor-pointer',
        isDragActive
          ? 'border-cipher-400 bg-cipher-500/10'
          : 'border-white/15 hover:border-cipher-500/50 bg-ink-800/40 hover:bg-ink-800/60',
        className
      )}
    >
      <input {...getInputProps()} />

      {file ? (
        <div className="p-4 flex items-center gap-3">
          {isImage ? (
            <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 border border-white/10">
              <img src={URL.createObjectURL(file)} alt="" className="w-full h-full object-cover" />
            </div>
          ) : (
            <div className="w-12 h-12 rounded-lg bg-cipher-500/10 border border-cipher-500/30 flex items-center justify-center flex-shrink-0">
              <File size={20} className="text-cipher-400" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-mono text-white/80 truncate">{file.name}</p>
            <p className="text-xs text-white/40">{(file.size / 1024).toFixed(1)} KB</p>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); onFile(null) }}
            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-white/40 hover:text-rose-400 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        <div className="p-8 flex flex-col items-center gap-3 text-center">
          <div className="w-12 h-12 rounded-xl bg-cipher-500/10 border border-cipher-500/20 flex items-center justify-center">
            <UploadCloud size={24} className="text-cipher-400" />
          </div>
          <div>
            <p className="text-sm text-white/60 font-display">{label}</p>
            {hint && <p className="text-xs text-white/30 mt-1">{hint}</p>}
          </div>
        </div>
      )}
    </div>
  )
}
