import { useEffect, useState } from 'react'
import { BookCover } from './BookCover'

interface CoverUploadFieldProps {
  file: File | null
  currentUrl?: string | null
  title: string
  onChange: (file: File | null) => void
}

export function CoverUploadField({ file, currentUrl, title, onChange }: CoverUploadFieldProps) {
  const [preview, setPreview] = useState('')
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    if (!file) { setPreview(''); return }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  function select(file: File | undefined) {
    setError(null)
    if (!file) return onChange(null)
    if (!['image/jpeg', 'image/png'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Choisissez une image JPEG ou PNG de 5 Mo maximum.')
      return
    }
    onChange(file)
  }

  return (
    <div className="flex flex-col gap-gutter-xs">
      <label className="flex flex-col gap-gutter-xs">
        <span className="font-label text-label-md">Image de couverture (JPEG/PNG, 5 Mo max.)</span>
        <input
          type="file"
          accept="image/jpeg,image/png"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'cover-upload-error' : undefined}
          onChange={(event) => select(event.target.files?.[0])}
          className={`h-11 px-gutter-md py-2 rounded-DEFAULT border ${error ? 'border-danger' : 'border-outline-strong'}`}
        />
      </label>
      {error && <p id="cover-upload-error" role="alert" className="text-sm font-medium text-danger">{error}</p>}
      {file || currentUrl ? <BookCover src={preview || currentUrl} alt={`Couverture de ${title}`} className="h-36 w-28 rounded object-cover" /> : null}
    </div>
  )
}
