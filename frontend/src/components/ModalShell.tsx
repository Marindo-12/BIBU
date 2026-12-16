import { useEffect, type MouseEvent, type ReactNode } from 'react'

interface ModalShellProps {
  title: string
  onClose: () => void
  children: ReactNode
  size?: string
  panelClassName?: string
  role?: 'dialog' | 'alertdialog'
  closeOnBackdrop?: boolean
  closeOnEscape?: boolean
  zIndex?: string
}

export function ModalShell({
  title,
  onClose,
  children,
  size = 'max-w-xl',
  panelClassName = '',
  role = 'dialog',
  closeOnBackdrop = true,
  closeOnEscape = true,
  zIndex = 'z-[80]',
}: ModalShellProps) {
  useEffect(() => {
    if (!closeOnEscape) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [closeOnEscape, onClose])

  const onBackdropMouseDown = (event: MouseEvent<HTMLDivElement>) => {
    if (closeOnBackdrop && event.target === event.currentTarget) onClose()
  }

  return (
    <div
      className={`fixed inset-0 ${zIndex} flex items-center justify-center overflow-y-auto overscroll-contain bg-black/55 p-4 backdrop-blur-[3px] sm:p-6`}
      onMouseDown={onBackdropMouseDown}
    >
      <section
        role={role}
        aria-modal="true"
        aria-label={title}
        className={`relative my-auto flex max-h-[min(90vh,56rem)] w-full ${size} flex-col gap-5 overflow-y-auto rounded-2xl border border-outline-strong bg-surface p-6 shadow-[0_24px_80px_color-mix(in_srgb,#000_45%,transparent)] ring-1 ring-black/15 ${panelClassName}`}
      >
        {children}
      </section>
    </div>
  )
}
