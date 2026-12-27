<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import api, { cleanParams, parseError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useLookups } from '@/composables/useLookups'
import { usePeriodFilter } from '@/composables/usePeriodFilter'
import { useToast } from '@/composables/useToast'
import { formatDate } from '@/utils/format'
import AppIcon from '@/components/AppIcon.vue'
import EmptyState from '@/components/EmptyState.vue'
import PeriodFilter from '@/components/PeriodFilter.vue'
import StatCard from '@/components/StatCard.vue'
import SplitBar from '@/components/SplitBar.vue'



const auth = useAuthStore()
const router = useRouter()
const toast = useToast()
const { lookups, load } = useLookups()
const { period, params, update, setPeriod, carryQuery } = usePeriodFilter('month')

const data = ref(null)
const loading = ref(true)

async function fetchOverview() {
  loading.value = true
  try {
    const response = await api.get('/dashboard/overview', { params: cleanParams(params.value) })
    data.value = response.data.data
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loading.value = false
  }
}

watch(params, fetchOverview, { deep: true })
onMounted(() => {
  fetchOverview()
  load('programs')
})

const people = computed(() => data.value?.people ?? {})
const attendance = computed(() => data.value?.attendance ?? {})
const maxAttendances = computed(() => Math.max(1, ...(data.value?.by_program ?? []).map((p) => p.attendances)))
const maxLocation = computed(() => Math.max(1, ...(data.value?.by_location ?? []).map((l) => l.total)))

function openProgram(program) {
  router.push({ name: 'dashboard-program', params: { id: program.id }, query: carryQuery.value })
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Dashboard</h1>
        <p class="page-subtitle">Olá, {{ auth.user?.name }}. Clique num programa para ver os seus cultos.</p>
      </div>
      <div class="row filters">
        <PeriodFilter
          :period="period"
          :date-from="params.date_from"
          :date-to="params.date_to"
          @period="setPeriod"
          @range="update"
        />
        <select class="select program-select" :value="params.program_id" @change="update({ program_id: $event.target.value })">
          <option value="">Todos os programas</option>
          <option v-for="program in lookups.programs" :key="program.id" :value="program.id">{{ program.name }}</option>
        </select>
      </div>
    </div>

    <p class="section-label">Pessoas (situação actual)</p>
    <div class="stats stats-6">
      <StatCard label="Pessoas registadas" :value="people.total" icon="people" :loading="loading"
        :hint="`${people.new_in_period ?? 0} nova(s) no período`" />
      <StatCard label="Membros" :value="people.members" icon="star" tone="green" :loading="loading"
        :hint="`${people.new_members_in_period ?? 0} novo(s) membro(s) no período`" />
      <StatCard label="Visitantes" :value="people.visitors" icon="userPlus" tone="yellow" :loading="loading" />
      <StatCard label="Programas activos" :value="data?.programs.active" icon="layers" tone="dark" :loading="loading"
        :hint="`${data?.programs.total ?? 0} no total`" />
      <StatCard label="Homens" :value="people.by_gender?.male" icon="user" tone="dark" :loading="loading"
        hint="Pessoas registadas" />
      <StatCard label="Mulheres" :value="people.by_gender?.female" icon="user" tone="red" :loading="loading"
        hint="Pessoas registadas" />
    </div>

    <p class="section-label">Cultos e presenças no período</p>
    <div class="stats stats-3">
      <StatCard label="Cultos" :value="attendance.worships" icon="church" tone="red" :loading="loading" />
      <StatCard label="Presenças" :value="attendance.attendances" icon="check" tone="blue" :loading="loading" />
      <StatCard label="Pessoas diferentes" :value="attendance.unique_people" icon="user" :loading="loading" />
    </div>

    <div class="columns">
      <section class="card">
        <div class="row" style="margin-bottom: 12px">
          <h2 class="card-title" style="margin: 0">Programas</h2>
          <span class="spacer" />
          <span class="faint">Ordenados por presenças</span>
        </div>

        <EmptyState v-if="!loading && !data?.by_program.length" icon="layers" title="Sem programas" />
        <div v-else class="table-wrap">
          <table class="table">
            <thead>
              <tr><th>Programa</th><th>Cultos</th><th>Presenças</th><th>Último culto</th><th /></tr>
            </thead>
            <tbody>
              <tr v-for="program in data?.by_program ?? []" :key="program.id" class="clickable" @click="openProgram(program)">
                <td data-label="Programa">
                  <div class="program-cell">
                    <span class="cell-main">{{ program.name }}</span>
                    <span v-if="!program.is_active" class="badge badge-inactive">Inactivo</span>
                    <div class="mini-bar"><span :style="{ width: `${(program.attendances / maxAttendances) * 100}%` }" /></div>
                  </div>
                </td>
                <td data-label="Cultos">{{ program.worships }}</td>
                <td data-label="Presenças"><strong>{{ program.attendances }}</strong></td>
                <td data-label="Último culto" class="faint">{{ formatDate(program.last_worship_date) }}</td>
                <td data-label="" class="actions"><AppIcon name="chevronRight" class="faint" /></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <h2 class="card-title">Composição da igreja</h2>
        <SplitBar
          :parts="[
            { label: 'Membros', value: people.members ?? 0, color: 'var(--c-green)' },
            { label: 'Visitantes', value: people.visitors ?? 0, color: 'var(--c-yellow)' },
          ]"
        />

        <h2 class="card-title" style="margin-top: 26px">Género das pessoas registadas</h2>
        <SplitBar
          :parts="[
            { label: 'Mulheres', value: people.by_gender?.female ?? 0, color: 'var(--c-red)' },
            { label: 'Homens', value: people.by_gender?.male ?? 0, color: 'var(--c-black)' },
          ]"
        />

        <h2 class="card-title" style="margin-top: 26px">Presenças no período</h2>
        <SplitBar
          :parts="[
            { label: 'De membros', value: attendance.member_attendances ?? 0, color: 'var(--c-green)' },
            { label: 'De visitantes', value: attendance.visitor_attendances ?? 0, color: 'var(--c-yellow)' },
          ]"
        />

        <h2 class="card-title" style="margin-top: 26px">Presentes no período por género</h2>
        <SplitBar
          :parts="[
            { label: 'Mulheres', value: attendance.by_gender?.female ?? 0, color: 'var(--c-red)' },
            { label: 'Homens', value: attendance.by_gender?.male ?? 0, color: 'var(--c-black)' },
          ]"
        />

        <RouterLink :to="{ name: 'people', query: { type: 'visitor' } }" class="btn btn-ghost btn-block" style="margin-top: 24px">
          Ver visitantes <AppIcon name="arrowRight" :size="16" />
        </RouterLink>
      </section>

      <section class="card locations-card">
        <div class="row" style="margin-bottom: 12px">
          <h2 class="card-title" style="margin: 0">Zonas / bairros</h2>
          <span class="spacer" />
          <span class="faint">Pessoas presentes no período</span>
        </div>
        <EmptyState v-if="!loading && !data?.by_location.length" icon="map" title="Sem presenças no período" />
        <div v-else class="location-list">
          <div v-for="location in data?.by_location ?? []" :key="location.id ?? 'none'" class="location-row">
            <span class="location-name" :class="{ faint: location.id === null }">{{ location.name }}</span>
            <span class="location-bar"><span :style="{ width: `${(location.total / maxLocation) * 100}%` }" /></span>
            <strong>{{ location.total }}</strong>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.filters { align-items: center; }
.program-select { width: auto; min-width: 190px; }
.section-label {
  margin: 0 0 10px;
  font-size: 0.76rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--c-text-faint);
}
.stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 22px;
}
.stats-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.stats-6 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.locations-card { grid-column: 1 / -1; }
.location-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  column-gap: 28px;
  max-height: 420px;
  overflow-y: auto;
}
.location-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 90px 34px;
  align-items: center;
  gap: 10px;
  padding: 7px 0;
  border-bottom: 1px solid var(--c-border);
  font-size: 0.88rem;
}
.location-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.location-bar { height: 6px; border-radius: 999px; background: var(--c-muted-bg); overflow: hidden; }
.location-bar span { display: block; height: 100%; background: var(--c-red); border-radius: 999px; }
.location-row strong { text-align: right; }
.columns { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 18px; align-items: start; }
.program-cell { display: flex; flex-direction: column; gap: 6px; align-items: flex-start; }
.mini-bar { width: 140px; height: 4px; border-radius: 999px; background: var(--c-muted-bg); overflow: hidden; }
.mini-bar span { display: block; height: 100%; background: var(--c-red); border-radius: 999px; }

@media (max-width: 1100px) {
  .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .stats-3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .columns { grid-template-columns: 1fr; }
}
@media (max-width: 560px) {
  .stats-3 { grid-template-columns: 1fr; }
}
@media (max-width: 640px) {
  .filters, .program-select { width: 100%; }
  .program-cell { align-items: flex-end; }
}
</style>
