import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { AlertCircle, X } from 'lucide-react'

interface AnimatedErrorToastProps {
  message: string
  onClose: () => void
}

export function AnimatedErrorToast({ message, onClose }: AnimatedErrorToastProps) {
  const toastRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const element = toastRef.current
    if (!element) return

    const animation = gsap.context(() => {
      gsap.fromTo(element, { y: -24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.32, ease: 'power3.out' })
    }, element)
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = window.setTimeout(() => {
      gsap.to(element, {
        y: reducedMotion ? 0 : -12,
        autoAlpha: 0,
        duration: reducedMotion ? 0 : 0.2,
        ease: 'power2.in',
        onComplete: onClose,
      })
    }, 3000)

    return () => {
      window.clearTimeout(timer)
      animation.revert()
    }
  }, [message, onClose])

  return (
    <div
      ref={toastRef}
      role="alert"
      aria-live="assertive"
      className="fixed inset-x-0 top-4 z-[120] mx-auto flex w-[min(92vw,38rem)] items-start gap-3 rounded-xl border border-danger bg-danger-soft px-4 py-3 text-on-danger-soft shadow-xl"
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-sm font-semibold text-pretty">{message}</p>
      <button type="button" aria-label="Fermer le message" onClick={onClose} className="rounded-md p-1 hover:bg-danger-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger">
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  )
}
