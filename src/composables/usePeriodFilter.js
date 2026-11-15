import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { todayIso } from '@/utils/format'

function iso(date) {
  const offset = date.getTimezoneOffset() * 60000
  return new Date(date.getTime() - offset).toISOString().slice(0, 10)
}

/** Períodos rápidos do dashboard. */
export const periodPresets = [
  { key: 'month', label: 'Este mês' },
  { key: '30d', label: 'Últimos 30 dias' },
  { key: '90d', label: 'Últimos 3 meses' },
  { key: 'year', label: 'Este ano' },
  { key: 'all', label: 'Tudo' },
  { key: 'custom', label: 'Personalizado' },
]

export function presetRange(key) {
  const today = new Date()
  switch (key) {
    case 'month':
      return { date_from: `${todayIso().slice(0, 8)}01`, date_to: todayIso() }
    case '30d':
      return { date_from: iso(new Date(today.getTime() - 29 * 86400000)), date_to: todayIso() }
    case '90d':
      return { date_from: iso(new Date(today.getTime() - 89 * 86400000)), date_to: todayIso() }
    case 'year':
      return { date_from: `${today.getFullYear()}-01-01`, date_to: todayIso() }
    default:
      return { date_from: '', date_to: '' }
  }
}

/**
 * Filtros do dashboard guardados na query string (?period=&date_from=&date_to=&program_id=),
 * para se manterem ao navegar entre visão geral → programa → culto e ao partilhar o link.
 */
export function usePeriodFilter(defaultPeriod = 'month') {
  const route = useRoute()
  const router = useRouter()

  const period = computed(() => route.query.period || defaultPeriod)

  const params = computed(() => {
    const range = period.value === 'custom'
      ? { date_from: route.query.date_from || '', date_to: route.query.date_to || '' }
      : presetRange(period.value)
    return { ...range, program_id: route.query.program_id || '' }
  })

  function update(changes) {
    const query = { ...route.query, ...changes }
    Object.keys(query).forEach((key) => (query[key] === '' || query[key] == null) && delete query[key])
    router.replace({ query })
  }

  function setPeriod(key) {
    if (key === 'custom') {
      update({ period: 'custom', ...params.value })
    } else {
      update({ period: key, date_from: '', date_to: '' })
    }
  }

  /** Query a levar para o próximo nível, para manter o mesmo período. */
  const carryQuery = computed(() => {
    const { period: p, date_from, date_to } = route.query
    return Object.fromEntries(Object.entries({ period: p, date_from, date_to }).filter(([, v]) => v))
  })

  return { period, params, update, setPeriod, carryQuery }
}
