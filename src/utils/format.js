const monthNamesShort = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
const weekdays = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']

/** "2026-11-22" → "22 nov 2026" (ou "domingo, 22 nov 2026"), sem desvios de fuso horário. */
export function formatDate(value, long = false) {
  if (!value) return '—'
  const [year, month, day] = String(value).slice(0, 10).split('-').map(Number)
  const text = `${day} ${monthNamesShort[month - 1]} ${year}`
  return long ? `${weekdays[new Date(year, month - 1, day).getDay()]}, ${text}` : text
}

/** "2026-11-22" → "nov" */
export function monthShort(value) {
  if (!value) return ''
  return monthNamesShort[Number(String(value).slice(5, 7)) - 1] ?? ''
}

/** "2026-11-22 09:15:00" → "22 nov 2026, 09:15" */
export function formatDateTime(value) {
  if (!value) return '—'
  const [datePart, timePart = ''] = String(value).split(/[ T]/)
  return `${formatDate(datePart)}${timePart ? `, ${timePart.slice(0, 5)}` : ''}`
}

/** "+258843799864" → "+258 84 379 9864" */
export function formatPhone(phone) {
  if (!phone) return '—'
  const match = String(phone).match(/^\+258(\d{2})(\d{3})(\d{4})$/)
  return match ? `+258 ${match[1]} ${match[2]} ${match[3]}` : phone
}

export function todayIso() {
  const now = new Date()
  const offset = now.getTimezoneOffset() * 60000
  return new Date(now.getTime() - offset).toISOString().slice(0, 10)
}

export function nowTime() {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

export function firstDayOfMonthIso() {
  return `${todayIso().slice(0, 8)}01`
}

/** Iniciais para o avatar: primeira letra da primeira e da última palavra ("Maria da Cossa" → "MC"). */
export function initials(name) {
  const words = String(name ?? '').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return '?'
  const first = words[0][0]
  const last = words.length > 1 ? words[words.length - 1][0] : ''
  return (first + last).toUpperCase()
}
