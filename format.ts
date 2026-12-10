export const formatMoney = (value: number, compact = false) => {
  const amount = Number.isFinite(value) ? value : 0
  if (compact && Math.abs(amount) >= 1_000_000) return `TZS ${(amount / 1_000_000).toFixed(1)}M`
  if (compact && Math.abs(amount) >= 100_000) return `TZS ${(amount / 1_000).toFixed(0)}K`
  return `TZS ${new Intl.NumberFormat('en-TZ', { maximumFractionDigits: 0 }).format(amount)}`
}

export const formatShort = (value: number) => {
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`
  if (Math.abs(value) >= 100_000) return `${(value / 1_000).toFixed(0)}K`
  return new Intl.NumberFormat('en-TZ', { maximumFractionDigits: 0 }).format(value)
}

export const formatDate = (value: string | Date, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-TZ', options ?? { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value))

export const formatTime = (value: string | Date) =>
  new Intl.DateTimeFormat('en-TZ', { hour: '2-digit', minute: '2-digit' }).format(new Date(value))

export const relativeDay = (value: string) => {
  const date = new Date(value)
  const today = new Date()
  if (date.toDateString() === today.toDateString()) return 'Leo'
  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === yesterday.toDateString()) return 'Jana'
  return formatDate(date, { day: 'numeric', month: 'short' })
}

export const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'D'

export const phoneForLink = (phone: string) => phone.replace(/[^\d+]/g, '').replace(/^\+/, '')

export const safeShareUrl = (channel: 'whatsapp' | 'sms' | 'email', phone: string, subject: string, message: string) => {
  const body = encodeURIComponent(message)
  if (channel === 'whatsapp') return `https://wa.me/${phoneForLink(phone)}?text=${body}`
  if (channel === 'sms') return `sms:${phone}?body=${body}`
  return `mailto:${encodeURIComponent(phone)}?subject=${encodeURIComponent(subject)}&body=${body}`
}

export const startOfDay = (date = new Date()) => {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}
