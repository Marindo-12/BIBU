import { useEffect, useState } from 'react'
import { BookOpen } from 'lucide-react'
import { resolveApiAssetUrl } from '../api'

interface BookCoverProps {
  src?: string | null
  alt: string
  className?: string
}

export function BookCover({ src, alt, className = '' }: BookCoverProps) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])

  if (!src || failed) {
    return (
      <div
        aria-label={alt}
        className={`bg-surface-container-low border border-outline flex flex-col items-center justify-center text-on-neutral-soft ${className}`}
      >
        <BookOpen className="w-5 h-5" aria-hidden="true" />
      </div>
    )
  }

  return <img src={resolveApiAssetUrl(src)} alt={alt} onError={() => setFailed(true)} className={className} />
}
