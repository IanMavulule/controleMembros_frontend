<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api, { cleanParams, parseError } from '@/services/api'
import { usePeriodFilter } from '@/composables/usePeriodFilter'
import { useToast } from '@/composables/useToast'
import { formatDate, monthShort } from '@/utils/format'
import AppIcon from '@/components/AppIcon.vue'
import AppPagination from '@/components/AppPagination.vue'
import EmptyState from '@/components/EmptyState.vue'
import ExportButton from '@/components/ExportButton.vue'
import PeriodFilter from '@/components/PeriodFilter.vue'
import SplitBar from '@/components/SplitBar.vue'
import StatCard from '@/components/StatCard.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { period, params, update, setPeriod, carryQuery } = usePeriodFilter('month')

const program = ref(null)
const stats = ref(null)
const worships = ref([])
const meta = ref(null)
const loading = ref(true)
const search = ref('')
const page = ref(1)

async function fetchData() {
  loading.value = true
  try {
    const { data } = await api.get(`/dashboard/programs/${route.params.id}`, {
      params: cleanParams({ ...params.value, program_id: '', search: search.value, page: page.value, per_page: 15 }),
    })
    program.value = data.program
    stats.value = data.stats
    worships.value = data.data
    meta.value = data.meta
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loading.value = false
  }
}

let timer
watch(search, () => {
  clearTimeout(timer)
  timer = setTimeout(() => {
    page.value = 1
    fetchData()
  }, 300)
})
watch(
  () => [params.value.date_from, params.value.date_to],
  () => {
    page.value = 1
    fetchData()
  },
)
onMounted(fetchData)

const maxCount = computed(() => Math.max(1, ...worships.value.map((w) => w.attendances_count)))

function openWorship(worship) {
  router.push({ name: 'dashboard-worship', params: { id: worship.id }, query: carryQuery.value })
}
</script>

<template>
  <div class="page">
    <RouterLink :to="{ name: 'dashboard', query: carryQuery }" class="back">
      <AppIcon name="chevronLeft" :size="16" /> Dashboard
    </RouterLink>

    <div class="page-header">
      <div>
        <p class="eyebrow">Programa</p>
        <h1 class="page-title">{{ program?.name ?? '…' }}</h1>
        <p v-if="program?.description" class="page-subtitle">{{ program.description }}</p>
      </div>
      <div class="row">
        <PeriodFilter :period="period" :date-from="params.date_from" :date-to="params.date_to" @period="setPeriod" @range="update" />
        <ExportButton
          url="/exports/worships"
          :params="{ program_id: route.params.id, date_from: params.date_from, date_to: params.date_to, search }"
          label="Exportar cultos"
        />
      </div>
    </div>

    <div class="stats">
      <StatCard label="Cultos" :value="stats?.worships" icon="church" tone="red" :loading="loading && !stats" />
      <StatCard label="Presenças" :value="stats?.attendances" icon="check" tone="blue" :loading="loading && !stats" />
      <StatCard label="Pessoas diferentes" :value="stats?.unique_people" icon="people" :loading="loading && !stats" />
    </div>

    <div class="columns">
      <section>
        <div class="toolbar">
          <div class="search-input" style="flex: 1">
            <AppIcon name="search" :size="16" />
            <input v-model="search" class="input" placeholder="Procurar culto por nome ou tema…" />
          </div>
        </div>

        <div v-if="loading && !worships.length" class="stack">
          <div v-for="n in 4" :key="n" class="skeleton" style="height: 56px; border-radius: 12px" />
        </div>
        <div v-else-if="!worships.length" class="card">
          <EmptyState icon="church" title="Sem cultos neste período" text="Experimente alargar o período." />
        </div>
        <div v-else class="table-wrap">
          <table class="table">
            <thead>
              <tr><th>Culto</th><th>Presentes</th><th>Membros</th><th>Visitantes</th><th /></tr>
            </thead>
            <tbody>
              <tr v-for="worship in worships" :key="worship.id" class="clickable" @click="openWorship(worship)">
                <td data-label="Culto">
                  <div class="worship-cell">
                    <div class="date-box">
                      <strong>{{ worship.date.slice(8, 10) }}</strong>
                      <span>{{ monthShort(worship.date) }}</span>
                    </div>
                    <div>
                      <div class="cell-main">{{ worship.name }}</div>
                      <div class="cell-sub">{{ worship.start_time }}{{ worship.end_time ? ` – ${worship.end_time}` : '' }} · {{ worship.title || 'Sem tema' }}</div>
                    </div>
                  </div>
                </td>
                <td data-label="Presentes">
                  <div class="count-cell">
                    <strong>{{ worship.attendances_count }}</strong>
                    <div class="mini-bar"><span :style="{ width: `${(worship.attendances_count / maxCount) * 100}%` }" /></div>
                  </div>
                </td>
                <td data-label="Membros"><span class="badge badge-member">{{ worship.members_count }}</span></td>
                <td data-label="Visitantes"><span class="badge badge-visitor">{{ worship.visitors_count }}</span></td>
                <td data-label="" class="actions"><AppIcon name="chevronRight" class="faint" /></td>
              </tr>
            </tbody>
          </table>
        </div>
        <AppPagination :meta="meta" @change="(p) => { page = p; fetchData() }" />
      </section>

      <aside class="stack">
        <section class="card">
          <h2 class="card-title">Presenças por tipo</h2>
          <SplitBar
            :parts="[
              { label: 'Membros', value: stats?.member_attendances ?? 0, color: 'var(--c-green)' },
              { label: 'Visitantes', value: stats?.visitor_attendances ?? 0, color: 'var(--c-yellow)' },
            ]"
          />
        </section>
        <section v-if="stats?.highest_attendance" class="card highlight" @click="openWorship({ id: stats.highest_attendance.worship_id })">
          <p class="eyebrow">Culto mais concorrido</p>
          <strong>{{ stats.highest_attendance.name }}</strong>
          <span class="muted">{{ formatDate(stats.highest_attendance.date, true) }}</span>
          <span class="big">{{ stats.highest_attendance.count }} <small>presentes</small></span>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.back { display: inline-flex; align-items: center; gap: 4px; margin-bottom: 14px; color: var(--c-text-soft); text-decoration: none; font-size: 0.9rem; font-weight: 500; }
.back:hover { color: var(--c-text); }
.eyebrow { margin: 0 0 4px; font-size: 0.76rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--c-red); }
.stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-bottom: 22px; }
.columns { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 18px; align-items: start; }
.worship-cell { display: flex; align-items: center; gap: 12px; }
.date-box { width: 44px; flex-shrink: 0; text-align: center; background: var(--c-muted-bg); border-radius: var(--radius-sm); padding: 4px 0; }
.date-box strong { display: block; font-size: 1rem; line-height: 1.2; }
.date-box span { font-size: 0.68rem; text-transform: uppercase; color: var(--c-text-faint); font-weight: 600; }
.count-cell { display: flex; align-items: center; gap: 10px; }
.mini-bar { width: 70px; height: 4px; border-radius: 999px; background: var(--c-muted-bg); overflow: hidden; }
.mini-bar span { display: block; height: 100%; background: var(--c-red); }
.highlight { cursor: pointer; display: flex; flex-direction: column; gap: 2px; }
.highlight:hover { border-color: #d3d6db; }
.big { font-size: 1.8rem; font-weight: 700; margin-top: 8px; }
.big small { font-size: 0.85rem; font-weight: 500; color: var(--c-text-soft); }

@media (max-width: 1100px) {
  .columns { grid-template-columns: 1fr; }
}
@media (max-width: 560px) {
  .stats { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .worship-cell { justify-content: flex-end; text-align: right; }
}
</style>
