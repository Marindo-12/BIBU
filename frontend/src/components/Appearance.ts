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
    background: '#f6f7f9', 'on-background': '#14181f', surface: '#ffffff', 'surface-container': '#f3f4f6', 'surface-container-low': '#eef0f3', 'surface-container-high': '#e5e7eb', 'surface-container-highest': '#d1d5db',
    outline: '#e3e6ea', 'outline-strong': '#cfd4da', 'on-surface': '#14181f', 'on-surface-variant': '#4b5563', 'on-neutral-soft': '#5b6573',
    danger: '#dc2626', 'on-danger': '#ffffff', 'danger-soft': '#fee2e2', 'on-danger-soft': '#991b1b', success: '#16a34a',
    'success-soft': '#dcfce7', 'on-success-soft': '#166534', warning: '#b96b12', 'warning-soft': '#fef3c7', 'on-warning-soft': '#92400e',
    info: '#2563a6', 'info-soft': '#dbeafe', 'on-info-soft': '#1e40af',
  },
  dark: {
    background: '#0d1015', 'on-background': '#e8ebf0', surface: '#151a21', 'surface-container': '#1b212a', 'surface-container-low': '#1c222b', 'surface-container-high': '#252d38', 'surface-container-highest': '#303a48',
    outline: '#262d38', 'outline-strong': '#364050', 'on-surface': '#e8ebf0', 'on-surface-variant': '#c2cad5', 'on-neutral-soft': '#98a2b3',
    danger: '#f87171', 'on-danger': '#1a0b0b', 'danger-soft': '#3a1618', 'on-danger-soft': '#fecaca', success: '#4ade80',
    'success-soft': '#12321f', 'on-success-soft': '#86efac', warning: '#fbbf24', 'warning-soft': '#352812', 'on-warning-soft': '#fde68a',
    info: '#60a5fa', 'info-soft': '#142d47', 'on-info-soft': '#bfdbfe',
  },
}

export const PALETTES: Record<PaletteId, { label: string; light: Tokens; dark: Tokens }> = {
  ocean: {
    label: 'Océan',
    light: { primary: '#0b3a5b', 'primary-hover': '#082f49', 'primary-active': '#06253a', 'on-primary': '#ffffff', accent: '#0d9488', 'accent-hover': '#0f766e', 'accent-active': '#115e59', 'on-accent': '#ffffff', 'accent-soft': '#ccfbf1', 'on-accent-soft': '#115e59' },
    dark: { primary: '#164565', 'primary-hover': '#1d567b', 'primary-active': '#246990', 'on-primary': '#ffffff', accent: '#2dd4bf', 'accent-hover': '#5eead4', 'accent-active': '#99f6e4', 'on-accent': '#042f2c', 'accent-soft': '#12332f', 'on-accent-soft': '#99f6e4' },
  },
  indigo: {
    label: 'Indigo',
    light: { primary: '#312e81', 'primary-hover': '#272566', 'primary-active': '#1e1b4b', 'on-primary': '#ffffff', accent: '#7c3aed', 'accent-hover': '#6d28d9', 'accent-active': '#5b21b6', 'on-accent': '#ffffff', 'accent-soft': '#ede9fe', 'on-accent-soft': '#5b21b6' },
    dark: { primary: '#302d68', 'primary-hover': '#3b377b', 'primary-active': '#48438e', 'on-primary': '#ffffff', accent: '#a78bfa', 'accent-hover': '#c4b5fd', 'accent-active': '#ddd6fe', 'on-accent': '#1e1b4b', 'accent-soft': '#2a2150', 'on-accent-soft': '#ddd6fe' },
  },
  terracotta: {
    label: 'Terracotta',
    light: { primary: '#7c2d12', 'primary-hover': '#65240e', 'primary-active': '#4c1d0b', 'on-primary': '#ffffff', accent: '#ea580c', 'accent-hover': '#c2410c', 'accent-active': '#9a3412', 'on-accent': '#ffffff', 'accent-soft': '#ffedd5', 'on-accent-soft': '#9a3412' },
    dark: { primary: '#713718', 'primary-hover': '#85421f', 'primary-active': '#99502a', 'on-primary': '#ffffff', accent: '#fb923c', 'accent-hover': '#fdba74', 'accent-active': '#fed7aa', 'on-accent': '#2a1206', 'accent-soft': '#3a2010', 'on-accent-soft': '#fed7aa' },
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
  profilePage: {
    title: 'Mon profil', personalInfo: 'Informations personnelles', personalDescription: 'Les modifications sont enregistrées sur votre compte.',
    firstName: 'Prénom', lastName: 'Nom', email: 'Adresse e-mail', phone: 'Téléphone', address: 'Adresse', saveProfile: 'Enregistrer le profil', saving: 'Enregistrement…',
    roleAdmin: 'Administrateur', roleLibrarian: 'Bibliothécaire', roleMember: 'Adhérent', personalSpace: 'Espace personnel', secureEmail: 'Compte sécurisé par e-mail',
    memberNumber: 'N° adhérent', status: 'Statut', category: 'Catégorie', password: 'Mot de passe', passwordDescription: 'Confirmez votre mot de passe actuel pour le remplacer.',
    currentPassword: 'Mot de passe actuel', newPassword: 'Nouveau mot de passe', confirmPassword: 'Confirmer le nouveau mot de passe', minPassword: '12 caractères minimum, avec majuscule, minuscule, chiffre et caractère spécial.',
    changePassword: 'Modifier le mot de passe', changingPassword: 'Modification…', passwordMismatch: 'La confirmation ne correspond pas au nouveau mot de passe.', profileUpdated: 'Votre profil a été mis à jour.',
    notifications: 'Notifications système', notificationsDescription: 'Choisissez les alertes visibles dans votre espace SGBIB.', overdue: 'Retards de prêt', overdueDescription: 'Alertes liées aux retours en retard.',
    reservation: 'Réservations', reservationDescription: 'Mise à disposition et suivi des réservations.', saveNotifications: 'Enregistrer les notifications', securityNote: 'Les alertes de sécurité, dont le code de connexion à deux facteurs, restent toujours actives.',
    profileUnavailable: 'Impossible de charger votre profil.', loading: 'Chargement du profil…', accountCategory: 'Catégorie',
  },
  dashboardPage: {
    overview: 'Vue d’ensemble', dashboard: 'Tableau de bord', staffSubtitle: 'Vue quotidienne de la bibliothèque', overviewSubtitle: 'Suivi des ressources et de la circulation', circulation: 'Circulation',
    totalCopies: 'Exemplaires au fonds', available: 'disponibles', activeLoans: 'Emprunts en cours', circulationActive: 'Circulation active', activeReservations: 'Réservations actives', readyPickup: 'prêtes au retrait',
    overdue: 'Emprunts en retard', overdueAction: 'Retards à traiter', actionRequired: 'Action requise', allClear: 'Aucun retard', newLoan: 'Nouveau prêt', recordReturn: 'Enregistrer un retour',
    overdueTitle: 'Emprunts en retard à traiter', overdueSubtitle: 'Échéances dépassées, classées par ancienneté', manageReturns: 'Gérer les retours', member: 'Adhérent', workCopy: 'Ouvrage / exemplaire', dueDate: 'Échéance', delay: 'Retard',
    noOverdue: 'Aucun emprunt en retard. Tout est à jour.', pickupTitle: 'À retirer au guichet', pickupSubtitle: 'Réservations disponibles pendant 48 h', viewAll: 'Tout voir', noReservations: 'Aucune réservation à retirer actuellement.',
    loansReturns: 'Emprunts et retours', lastSevenDays: 'Activité des sept derniers jours', recentActivity: 'Activité récente', recentOperations: 'Dernières opérations enregistrées', noActivity: 'Aucune activité enregistrée pour le moment.',
    catalog: 'Accéder au catalogue', admin: 'Pilotage', resources: 'Ressources', fundMembers: 'État du fonds et des membres', popularBooks: 'Ouvrages populaires', mostBorrowed: 'Les plus empruntés', noPopularBooks: 'Pas encore de prêts à afficher.',
    totalMembers: 'adhérents', memberAccess: 'Accéder aux fiches membres', viewCopies: 'Consulter les exemplaires', recentLoans: 'Activité récente', recentLoansSubtitle: 'Derniers prêts et retours enregistrés', viewLoans: 'Voir les emprunts', operation: 'Opération', detail: 'Détail', time: 'Heure', type: 'Type', loan: 'Prêt', returned: 'Retour',
    availablePercent: 'Disponibilité', loadingError: 'Impossible de charger le tableau de bord :', retry: 'Réessayer', loadingDashboard: 'Chargement du tableau de bord…', noCopies: 'Aucun exemplaire enregistré.', noLoans: 'Aucun prêt enregistré.', loanCount: 'prêts', administration: 'Administration', lateCount: (n: number) => `${n} emprunt(s) en retard`, daysSuffix: 'j', loanOf: 'Emprunt de', returnOf: 'Retour de',
  },
}
type Dict = typeof fr

const en: Dict = {
  ...fr,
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
  profilePage: {
    title: 'My profile', personalInfo: 'Personal information', personalDescription: 'Changes are saved to your account.',
    firstName: 'First name', lastName: 'Last name', email: 'Email address', phone: 'Phone', address: 'Address', saveProfile: 'Save profile', saving: 'Saving…',
    roleAdmin: 'Administrator', roleLibrarian: 'Librarian', roleMember: 'Member', personalSpace: 'Personal space', secureEmail: 'Account secured by email',
    memberNumber: 'Member number', status: 'Status', category: 'Category', password: 'Password', passwordDescription: 'Confirm your current password to replace it.',
    currentPassword: 'Current password', newPassword: 'New password', confirmPassword: 'Confirm new password', minPassword: 'At least 12 characters, including uppercase, lowercase, a number, and a special character.',
    changePassword: 'Change password', changingPassword: 'Changing…', passwordMismatch: 'The confirmation does not match the new password.', profileUpdated: 'Your profile has been updated.',
    notifications: 'System notifications', notificationsDescription: 'Choose the alerts shown in your SGBIB space.', overdue: 'Overdue loans', overdueDescription: 'Alerts about late returns.',
    reservation: 'Reservations', reservationDescription: 'Reservation availability and tracking.', saveNotifications: 'Save notifications', securityNote: 'Security alerts, including two-factor sign-in codes, always remain active.',
    profileUnavailable: 'Unable to load your profile.', loading: 'Loading profile…', accountCategory: 'Category',
  },
  dashboardPage: {
    overview: 'Overview', dashboard: 'Dashboard', staffSubtitle: 'Daily view of the library', overviewSubtitle: 'Resources and circulation at a glance', circulation: 'Circulation',
    totalCopies: 'Copies in collection', available: 'available', activeLoans: 'Active loans', circulationActive: 'Currently in circulation', activeReservations: 'Active reservations', readyPickup: 'ready for pickup',
    overdue: 'Overdue loans', overdueAction: 'Overdue to handle', actionRequired: 'Action required', allClear: 'No overdue loans', newLoan: 'New loan', recordReturn: 'Record a return',
    overdueTitle: 'Overdue loans to handle', overdueSubtitle: 'Past due dates, ordered by age', manageReturns: 'Manage returns', member: 'Member', workCopy: 'Book / copy', dueDate: 'Due date', delay: 'Overdue',
    noOverdue: 'No overdue loans. Everything is up to date.', pickupTitle: 'Ready for pickup', pickupSubtitle: 'Reservations held for 48 hours', viewAll: 'View all', noReservations: 'No reservations are ready for pickup.',
    loansReturns: 'Loans and returns', lastSevenDays: 'Activity over the last seven days', recentActivity: 'Recent activity', recentOperations: 'Latest recorded operations', noActivity: 'No activity has been recorded yet.',
    catalog: 'Open catalogue', admin: 'Insights', resources: 'Resources', fundMembers: 'Collection and members', popularBooks: 'Popular books', mostBorrowed: 'Most borrowed', noPopularBooks: 'No loans to show yet.',
    totalMembers: 'members', memberAccess: 'Open member records', viewCopies: 'View copies', recentLoans: 'Recent activity', recentLoansSubtitle: 'Latest recorded loans and returns', viewLoans: 'View loans', operation: 'Operation', detail: 'Details', time: 'Time', type: 'Type', loan: 'Loan', returned: 'Return',
    availablePercent: 'Availability', loadingError: 'Unable to load the dashboard:', retry: 'Retry', loadingDashboard: 'Loading dashboard…', noCopies: 'No copies have been registered.', noLoans: 'No loans recorded.', loanCount: 'loans', administration: 'Administration', lateCount: (n) => `${n} overdue loan(s)`, daysSuffix: 'd', loanOf: 'Loan of', returnOf: 'Return of',
  },
}

const ar: Dict = {
  ...fr,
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
  profilePage: {
    title: 'ملفي الشخصي', personalInfo: 'المعلومات الشخصية', personalDescription: 'يتم حفظ التغييرات في حسابك.',
    firstName: 'الاسم الشخصي', lastName: 'النسب', email: 'البريد الإلكتروني', phone: 'الهاتف', address: 'العنوان', saveProfile: 'حفظ الملف الشخصي', saving: 'جارٍ الحفظ…',
    roleAdmin: 'مدير', roleLibrarian: 'أمين المكتبة', roleMember: 'منخرط', personalSpace: 'المساحة الشخصية', secureEmail: 'الحساب محمي بالبريد الإلكتروني',
    memberNumber: 'رقم المنخرط', status: 'الحالة', category: 'الفئة', password: 'كلمة المرور', passwordDescription: 'أدخل كلمة المرور الحالية لتغييرها.',
    currentPassword: 'كلمة المرور الحالية', newPassword: 'كلمة المرور الجديدة', confirmPassword: 'تأكيد كلمة المرور الجديدة', minPassword: '12 حرفاً على الأقل، مع حرف كبير وآخر صغير ورقم ورمز خاص.',
    changePassword: 'تغيير كلمة المرور', changingPassword: 'جارٍ التغيير…', passwordMismatch: 'تأكيد كلمة المرور لا يطابق القيمة الجديدة.', profileUpdated: 'تم تحديث ملفك الشخصي.',
    notifications: 'إشعارات النظام', notificationsDescription: 'اختر التنبيهات التي تظهر في فضاء SGBIB.', overdue: 'الإعارات المتأخرة', overdueDescription: 'تنبيهات الإرجاع المتأخر.',
    reservation: 'الحجوزات', reservationDescription: 'توفر الحجوزات وتتبعها.', saveNotifications: 'حفظ الإشعارات', securityNote: 'تبقى تنبيهات الأمان، بما فيها رموز التحقق بخطوتين، مفعلة دائماً.',
    profileUnavailable: 'تعذر تحميل ملفك الشخصي.', loading: 'جارٍ تحميل الملف الشخصي…', accountCategory: 'الفئة',
  },
  dashboardPage: {
    overview: 'نظرة عامة', dashboard: 'لوحة القيادة', staffSubtitle: 'نظرة يومية على المكتبة', overviewSubtitle: 'متابعة الموارد والإعارات', circulation: 'الإعارة',
    totalCopies: 'النسخ في الرصيد', available: 'متاحة', activeLoans: 'الإعارات الجارية', circulationActive: 'قيد الإعارة حالياً', activeReservations: 'الحجوزات النشطة', readyPickup: 'جاهزة للسحب',
    overdue: 'الإعارات المتأخرة', overdueAction: 'متأخرات للمعالجة', actionRequired: 'إجراء مطلوب', allClear: 'لا توجد تأخيرات', newLoan: 'إعارة جديدة', recordReturn: 'تسجيل إرجاع',
    overdueTitle: 'الإعارات المتأخرة للمعالجة', overdueSubtitle: 'المواعيد المنتهية، حسب مدة التأخير', manageReturns: 'إدارة الإرجاع', member: 'المنخرط', workCopy: 'الكتاب / النسخة', dueDate: 'تاريخ الاستحقاق', delay: 'التأخير',
    noOverdue: 'لا توجد إعارات متأخرة. كل شيء محدث.', pickupTitle: 'جاهز للسحب من المكتب', pickupSubtitle: 'الحجوزات متاحة لمدة 48 ساعة', viewAll: 'عرض الكل', noReservations: 'لا توجد حجوزات جاهزة للسحب حالياً.',
    loansReturns: 'الإعارات والإرجاعات', lastSevenDays: 'نشاط الأيام السبعة الماضية', recentActivity: 'النشاط الأخير', recentOperations: 'آخر العمليات المسجلة', noActivity: 'لا يوجد نشاط مسجل حالياً.',
    catalog: 'فتح الفهرس', admin: 'لوحة الإدارة', resources: 'الموارد', fundMembers: 'حالة الرصيد والمنخرطين', popularBooks: 'الكتب الشائعة', mostBorrowed: 'الأكثر إعارة', noPopularBooks: 'لا توجد إعارات لعرضها بعد.',
    totalMembers: 'منخرطين', memberAccess: 'فتح ملفات المنخرطين', viewCopies: 'عرض النسخ', recentLoans: 'النشاط الأخير', recentLoansSubtitle: 'آخر الإعارات والإرجاعات المسجلة', viewLoans: 'عرض الإعارات', operation: 'العملية', detail: 'التفاصيل', time: 'الوقت', type: 'النوع', loan: 'إعارة', returned: 'إرجاع',
    availablePercent: 'التوفر', loadingError: 'تعذر تحميل لوحة القيادة:', retry: 'إعادة المحاولة', loadingDashboard: 'جارٍ تحميل لوحة القيادة…', noCopies: 'لم يتم تسجيل أي نسخة.', noLoans: 'لا توجد إعارات مسجلة.', loanCount: 'إعارات', administration: 'الإدارة', lateCount: (n) => `${n} إعارة متأخرة`, daysSuffix: 'ي', loanOf: 'إعارة كتاب', returnOf: 'إرجاع كتاب',
  },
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
media?.addEventListener('change', () => {
  if (prefs.mode !== 'system') return
  apply(prefs)
  listeners.forEach((listener) => listener())
})

export function useAppearance() {
  const p = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb) } },
    () => prefs,
    () => DEFAULTS,
  )
  return { ...p, t: DICT[p.lang], locale: LOCALES[p.lang], set: setAppearance }
}
