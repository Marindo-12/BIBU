import { useState } from 'react'
import { BookOpen } from 'lucide-react'

interface BookCoverProps {
  src: string
  alt: string
  className?: string
}

export function BookCover({ src, alt, className = '' }: BookCoverProps) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div
        aria-label={alt}
        className={`bg-surface-container-low border border-outline flex flex-col items-center justify-center text-primary/60 ${className}`}
      >
        <BookOpen className="w-5 h-5" aria-hidden="true" />
      </div>
    )
  }

  return <img src={src} alt={alt} onError={() => setFailed(true)} className={className} />
}