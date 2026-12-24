const LEVELS = [
  { label: 'Faible', bar: 'bg-red-600' },
  { label: 'Moyen', bar: 'bg-amber-500' },
  { label: 'Bon', bar: 'bg-lime-600' },
  { label: 'Fort', bar: 'bg-green-700' },
]

// Score de 1 à 4 : la longueur compte le plus, puis la variété des caractères
function getScore(password: string): number {
  if (password.length < 8) return 1

  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length

  let score = 1
  if (variety >= 2) score++
  if (variety >= 3) score++
  if (password.length >= 12) score++

  // Mots de passe courants ou un seul caractère répété
  if (/^(.)\1+$|password|motdepasse|azerty|qwerty|123456/i.test(password)) return 1

  return Math.min(score, 4)
}

export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null

  const score = getScore(password)
  const level = LEVELS[score - 1]

  return (
    <div className="mt-2">
      <div className="flex gap-1" aria-hidden="true">
        {LEVELS.map((l, i) => (
          <span
            key={l.label}
            className={`h-1.5 flex-1 rounded-full transition-colors ${i < score ? level.bar : 'bg-outline'}`}
          />
        ))}
      </div>
      <p className="mt-1 text-xs text-on-neutral-soft" aria-live="polite">
        Force du mot de passe : <span className="font-semibold text-on-surface">{level.label}</span>
      </p>
    </div>
  )
}