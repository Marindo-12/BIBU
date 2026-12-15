import { useSyncExternalStore } from 'react'

export type Mode = 'light' | 'dark' | 'system'
export type Lang = 'fr' | 'en' | 'ar'
export type PaletteId = 'ocean' | 'indigo' | 'terracotta'

interface Prefs { mode: Mode; lang: Lang; palette: PaletteId }
type Tokens = Record<string, string>

const KEY = 'bibu:appearance'
const DEFAULTS: Prefs = { mode: 'system', lang: 'fr', palette: 'ocean' }

/* ---------- Couleurs : neutres communs + 3 systèmes (primary / accent) ---------- */
const NEUTRALS: Record<'light' | 'dark', Tokens> = {
  light: {
    background: '#f6f7f9', surface: '#ffffff', 'surface-container-low': '#eef0f3',
    outline: '#e3e6ea', 'outline-strong': '#cfd4da', 'on-surface': '#14181f', 'on-neutral-soft': '#5b6573',
    danger: '#dc2626', 'on-danger': '#ffffff', 'danger-soft': '#fee2e2', 'on-danger-soft': '#991b1b', success: '#16a34a',
  },
  dark: {
    background: '#0d1015', surface: '#151a21', 'surface-container-low': '#1c222b',
    outline: '#262d38', 'outline-strong': '#364050', 'on-surface': '#e8ebf0', 'on-neutral-soft': '#98a2b3',
    danger: '#f87171', 'on-danger': '#1a0b0b', 'danger-soft': '#3a1618', 'on-danger-soft': '#fecaca', success: '#4ade80',
  },
}

export const PALETTES: Record<PaletteId, { label: string; light: Tokens; dark: Tokens }> = {
  ocean: {
    label: 'Océan',
    light: { primary: '#0b3a5b', 'primary-hover': '#082f49', 'primary-active': '#06253a', 'on-primary': '#ffffff', accent: '#0d9488', 'accent-hover': '#0f766e', 'accent-active': '#115e59', 'on-accent': '#ffffff', 'accent-soft': '#ccfbf1', 'on-accent-soft': '#115e59' },
    dark: { primary: '#7cc4f0', 'primary-hover': '#a5d7f7', 'primary-active': '#c6e5fa', 'on-primary': '#08202f', accent: '#2dd4bf', 'accent-hover': '#5eead4', 'accent-active': '#99f6e4', 'on-accent': '#042f2c', 'accent-soft': '#12332f', 'on-accent-soft': '#99f6e4' },
  },
  indigo: {
    label: 'Indigo',
    light: { primary: '#312e81', 'primary-hover': '#272566', 'primary-active': '#1e1b4b', 'on-primary': '#ffffff', accent: '#7c3aed', 'accent-hover': '#6d28d9', 'accent-active': '#5b21b6', 'on-accent': '#ffffff', 'accent-soft': '#ede9fe', 'on-accent-soft': '#5b21b6' },
    dark: { primary: '#a5b4fc', 'primary-hover': '#c7d2fe', 'primary-active': '#e0e7ff', 'on-primary': '#1e1b4b', accent: '#a78bfa', 'accent-hover': '#c4b5fd', 'accent-active': '#ddd6fe', 'on-accent': '#1e1b4b', 'accent-soft': '#2a2150', 'on-accent-soft': '#ddd6fe' },
  },
  terracotta: {
    label: 'Terracotta',
    light: { primary: '#7c2d12', 'primary-hover': '#65240e', 'primary-active': '#4c1d0b', 'on-primary': '#ffffff', accent: '#ea580c', 'accent-hover': '#c2410c', 'accent-active': '#9a3412', 'on-accent': '#ffffff', 'accent-soft': '#ffedd5', 'on-accent-soft': '#9a3412' },
    dark: { primary: '#fdba74', 'primary-hover': '#fed7aa', 'primary-active': '#ffedd5', 'on-primary': '#2a1206', accent: '#fb923c', 'accent-hover': '#fdba74', 'accent-active': '#fed7aa', 'on-accent': '#2a1206', 'accent-soft': '#3a2010', 'on-accent-soft': '#fed7aa' },
  },
}

/* ---------- Traductions du Layout ---------- */
const fr = {
  overview: 'Vue générale', documents: 'Gestion documentaire', circulation: 'Circulation', people: 'Gestion des personnes',
  pilot: 'Pilotage', pilotAdmin: 'Pilotage & Administration',
  dashboard: 'Tableau de bord', catalogue: 'Catalogue', copies: 'Exemplaires', authors: 'Auteurs',
  loans: 'Emprunts & Retours', reservations: 'Réservations', members: 'Adhérents', stats: 'Statistiques',
  administration: 'Administration', mySpace: 'Mon espace', profile: 'Mon profil', logout: 'Déconnexion',
  search: 'Rechercher...', notifications: 'Notifications', notifSub: 'Alertes de la bibliothèque',
  openMenu: 'Ouvrir le menu', closeMenu: 'Fermer le menu', expand: 'Développer', collapse: 'Réduire', close: 'Fermer',
  appearance: 'Apparence', toDark: 'Mode sombre', toLight: 'Mode clair', theme: 'Thème', light: 'Clair', dark: 'Sombre', system: 'Auto', language: 'Langue', palette: 'Couleurs',
  overdueTitle: (n: number) => `${n} emprunt(s) en retard`, overdueHint: 'Vérifier les relances et retours.',
  resTitle: (n: number) => `${n} réservation(s) active(s)`, resHint: 'Consulter la file FIFO.',
  memberLate: (n: number) => `${n} prêt(s) en retard · Voir mon espace`,
  memberReady: (n: number) => `${n} réservation(s) prête(s) à retirer · Voir mon espace`,
  noAlerts: 'Aucune nouvelle alerte pour le moment.', alertsOff: 'Les alertes sont désactivées dans votre profil.',
}
type Dict = typeof fr

const en: Dict = {
  overview: 'Overview', documents: 'Collection', circulation: 'Circulation', people: 'People',
  pilot: 'Insights', pilotAdmin: 'Insights & Admin',
  dashboard: 'Dashboard', catalogue: 'Catalogue', copies: 'Copies', authors: 'Authors',
  loans: 'Loans & Returns', reservations: 'Reservations', members: 'Members', stats: 'Statistics',
  administration: 'Administration', mySpace: 'My space', profile: 'My profile', logout: 'Log out',
  search: 'Search...', notifications: 'Notifications', notifSub: 'Library alerts',
  openMenu: 'Open menu', closeMenu: 'Close menu', expand: 'Expand', collapse: 'Collapse', close: 'Close',
  appearance: 'Appearance', toDark: 'Dark mode', toLight: 'Light mode', theme: 'Theme', light: 'Light', dark: 'Dark', system: 'Auto', language: 'Language', palette: 'Colors',
  overdueTitle: (n) => `${n} overdue loan(s)`, overdueHint: 'Check reminders and returns.',
  resTitle: (n) => `${n} active reservation(s)`, resHint: 'View the queue.',
  memberLate: (n) => `${n} overdue loan(s) · See my space`,
  memberReady: (n) => `${n} reservation(s) ready for pickup · See my space`,
  noAlerts: 'No new alerts right now.', alertsOff: 'Alerts are turned off in your profile.',
}

const ar: Dict = {
  overview: 'نظرة عامة', documents: 'تدبير الوثائق', circulation: 'الإعارة', people: 'تدبير الأشخاص',
  pilot: 'القيادة', pilotAdmin: 'القيادة والإدارة',
  dashboard: 'لوحة القيادة', catalogue: 'الفهرس', copies: 'النسخ', authors: 'المؤلفون',
  loans: 'الإعارة والإرجاع', reservations: 'الحجوزات', members: 'المنخرطون', stats: 'الإحصائيات',
  administration: 'الإدارة', mySpace: 'فضائي', profile: 'ملفي الشخصي', logout: 'تسجيل الخروج',
  search: 'بحث...', notifications: 'الإشعارات', notifSub: 'تنبيهات المكتبة',
  openMenu: 'فتح القائمة', closeMenu: 'إغلاق القائمة', expand: 'توسيع', collapse: 'طي', close: 'إغلاق',
  appearance: 'المظهر', toDark: 'الوضع الداكن', toLight: 'الوضع الفاتح', theme: 'النمط', light: 'فاتح', dark: 'داكن', system: 'تلقائي', language: 'اللغة', palette: 'الألوان',
  overdueTitle: (n) => `${n} إعارة متأخرة`, overdueHint: 'تحقق من التذكيرات والإرجاعات.',
  resTitle: (n) => `${n} حجز نشط`, resHint: 'عرض قائمة الانتظار.',
  memberLate: (n) => `${n} إعارة متأخرة · فضائي`,
  memberReady: (n) => `${n} حجز جاهز للسحب · فضائي`,
  noAlerts: 'لا توجد تنبيهات جديدة.', alertsOff: 'التنبيهات معطلة في ملفك الشخصي.',
}

export const DICT: Record<Lang, Dict> = { fr, en, ar }
export const LOCALES: Record<Lang, string> = { fr: 'fr-FR', en: 'en-US', ar: 'ar-MA-u-nu-latn' }

/* ---------- Store (localStorage) : aucun Provider nécessaire ---------- */
function load(): Prefs {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Prefs>
    return {
      mode: stored.mode === 'light' || stored.mode === 'dark' || stored.mode === 'system' ? stored.mode : DEFAULTS.mode,
      lang: stored.lang === 'fr' || stored.lang === 'en' || stored.lang === 'ar' ? stored.lang : DEFAULTS.lang,
      palette: stored.palette === 'ocean' || stored.palette === 'indigo' || stored.palette === 'terracotta' ? stored.palette : DEFAULTS.palette,
    }
  } catch { return DEFAULTS }
}

let prefs: Prefs = typeof window === 'undefined' ? DEFAULTS : load()
const listeners = new Set<() => void>()
const media = typeof window === 'undefined' ? null : window.matchMedia('(prefers-color-scheme: dark)')

function apply(p: Prefs) {
  if (typeof document === 'undefined') return
  const dark = p.mode === 'dark' || (p.mode === 'system' && !!media?.matches)
  const root = document.documentElement
  const tokens = { ...NEUTRALS[dark ? 'dark' : 'light'], ...PALETTES[p.palette][dark ? 'dark' : 'light'] }
  for (const [name, value] of Object.entries(tokens)) root.style.setProperty(`--color-${name}`, value)
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
  root.lang = p.lang
  root.dir = p.lang === 'ar' ? 'rtl' : 'ltr'
}

export function setAppearance(patch: Partial<Prefs>) {
  prefs = { ...prefs, ...patch }
  try { localStorage.setItem(KEY, JSON.stringify(prefs)) } catch { /* stockage indisponible */ }
  apply(prefs)
  listeners.forEach((l) => l())
}

apply(prefs)
media?.addEventListener('change', () => prefs.mode === 'system' && apply(prefs))

export function useAppearance() {
  const p = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb) } },
    () => prefs,
    () => DEFAULTS,
  )
  return { ...p, t: DICT[p.lang], locale: LOCALES[p.lang], set: setAppearance }
}
