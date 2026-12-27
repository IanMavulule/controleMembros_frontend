<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import api, { cleanParams, parseError } from '@/services/api'
import { useLookups } from '@/composables/useLookups'
import { usePeriodFilter } from '@/composables/usePeriodFilter'
import { useToast } from '@/composables/useToast'
import { formatDate, formatDateTime, formatPhone } from '@/utils/format'
import AppIcon from '@/components/AppIcon.vue'
import AppPagination from '@/components/AppPagination.vue'
import EmptyState from '@/components/EmptyState.vue'
import ExportButton from '@/components/ExportButton.vue'
import RefreshButton from '@/components/RefreshButton.vue'
import SplitBar from '@/components/SplitBar.vue'
import StatCard from '@/components/StatCard.vue'

const route = useRoute()
const toast = useToast()
const { lookups, load } = useLookups()
const { carryQuery } = usePeriodFilter('month')

const worship = ref(null)
const stats = ref(null)

const filters = reactive({ search: '', type: '', gender: '', class_group_id: '', location_id: '', page: 1 })
const people = ref([])
const meta = ref(null)
const loadingPeople = ref(true)

async function fetchStats() {
  try {
    const { data } = await api.get(`/dashboard/worships/${route.params.id}`)
    worship.value = data.data.worship
    stats.value = data.data.stats
  } catch (error) {
    toast.error(parseError(error).message)
  }
}

async function fetchPeople() {
  loadingPeople.value = true
  try {
    const { data } = await api.get(`/worships/${route.params.id}/attendances`, {
      params: cleanParams({ ...filters, per_page: 25 }),
    })
    people.value = data.data
    meta.value = data.meta
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loadingPeople.value = false
  }
}

/** Volta a pedir os dados do culto, mantendo os filtros e a página actuais. */
function refresh() {
  return Promise.all([fetchStats(), fetchPeople()])
}

let timer
watch(
  () => [filters.search, filters.type, filters.gender, filters.class_group_id, filters.location_id],
  () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      filters.page = 1
      fetchPeople()
    }, 300)
  },
)

onMounted(() => {
  load('classGroups')
  fetchStats()
  fetchPeople()
})

const maxClass = computed(() => Math.max(1, ...(stats.value?.by_class_group ?? []).map((c) => c.total)))
const maxLocation = computed(() => Math.max(1, ...(stats.value?.by_location ?? []).map((l) => l.total)))
/** Zona/bairro escolhida no painel (para mostrar o filtro activo). */
const selectedLocation = computed(() =>
  (stats.value?.by_location ?? []).find((location) => String(location.id) === String(filters.location_id)),
)
const hasFilters = computed(
  () => filters.search || filters.type || filters.gender || filters.class_group_id || filters.location_id,
)

function clearFilters() {
  Object.assign(filters, { search: '', type: '', gender: '', class_group_id: '', location_id: '' })
}
</script>

<template>
  <div class="page">
    <nav class="crumbs">
      <RouterLink :to="{ name: 'dashboard', query: carryQuery }">Dashboard</RouterLink>
      <AppIcon name="chevronRight" :size="14" />
      <RouterLink v-if="worship" :to="{ name: 'dashboard-program', params: { id: worship.program_id }, query: carryQuery }">
        {{ worship.program?.name }}
      </RouterLink>
      <AppIcon name="chevronRight" :size="14" />
      <span>{{ worship?.name }}</span>
    </nav>

    <div class="page-header">
      <div>
        <p class="eyebrow">Culto</p>
        <h1 class="page-title">{{ worship?.name ?? '…' }}</h1>
        <p v-if="worship" class="page-subtitle">
          {{ formatDate(worship.date, true) }} · {{ worship.start_time }}{{ worship.end_time ? ` – ${worship.end_time}` : ' (em curso)' }}
          <template v-if="worship.title"> · “{{ worship.title }}”</template>
        </p>
      </div>
      <div class="row">
        <RefreshButton :action="refresh" />
        <ExportButton
          v-if="worship"
          :url="`/exports/worships/${worship.id}/attendances`"
          :params="{
            search: filters.search,
            type: filters.type,
            gender: filters.gender,
            class_group_id: filters.class_group_id,
            location_id: filters.location_id,
          }"
          label="Exportar presentes"
        />
        <RouterLink v-if="worship" :to="{ name: 'worship', params: { id: worship.id } }" class="btn btn-ghost">
          <AppIcon :name="worship.end_time ? 'church' : 'edit'" :size="16" /> {{ worship.end_time ? 'Ver culto' : 'Gerir presenças' }}
        </RouterLink>
      </div>
    </div>

    <div class="stats">
      <StatCard label="Presentes" :value="stats?.total" icon="people" :loading="!stats" />
      <StatCard label="Membros" :value="stats?.members" icon="star" tone="green" :loading="!stats" />
      <StatCard label="Visitantes" :value="stats?.visitors" icon="userPlus" tone="yellow" :loading="!stats" />
      <StatCard label="Primeira vez" :value="stats?.first_time" icon="flag" tone="red" :loading="!stats"
        hint="Sem presenças em cultos anteriores" />
      <StatCard label="Homens" :value="stats?.by_gender.male" icon="user" tone="dark" :loading="!stats" />
      <StatCard label="Mulheres" :value="stats?.by_gender.female" icon="user" tone="red" :loading="!stats" />
    </div>

    <div class="columns">
      <section>
        <div class="toolbar">
          <div class="search-input" style="flex: 1">
            <AppIcon name="search" :size="16" />
            <input v-model="filters.search" class="input" placeholder="Nome ou número…" />
          </div>
          <select v-model="filters.type" class="select">
            <option value="">Todos os tipos</option>
            <option value="member">Só membros</option>
            <option value="visitor">Só visitantes</option>
            <option value="obreiro">Só obreiros</option>
          </select>
          <select v-model="filters.gender" class="select">
            <option value="">Todos os géneros</option>
            <option value="female">Feminino</option>
            <option value="male">Masculino</option>
          </select>
          <select v-model="filters.class_group_id" class="select">
            <option value="">Todas as turmas</option>
            <option v-for="classGroup in lookups.classGroups" :key="classGroup.id" :value="classGroup.id">{{ classGroup.name }}</option>
          </select>
          <button v-if="hasFilters" class="btn btn-ghost btn-sm" @click="clearFilters">Limpar</button>
        </div>

        <div v-if="loadingPeople && !people.length" class="stack">
          <div v-for="n in 4" :key="n" class="skeleton" style="height: 52px; border-radius: 10px" />
        </div>
        <div v-else-if="!people.length" class="card">
          <EmptyState icon="people" :title="hasFilters ? 'Ninguém corresponde aos filtros' : 'Sem presenças neste culto'" />
        </div>
        <div v-else class="table-wrap">
          <table class="table">
            <thead>
              <tr><th>Pessoa</th><th>Turma</th><th>Tipo</th><th>Presenças</th><th>Registo</th></tr>
            </thead>
            <tbody>
              <tr v-for="person in people" :key="person.id">
                <td data-label="Pessoa">
                  <div>
                    <div class="cell-main">{{ person.full_name }}</div>
                    <div class="cell-sub">{{ formatPhone(person.phone) }} · {{ person.gender_label }}</div>
                  </div>
                </td>
                <td data-label="Turma">{{ person.class_group?.name ?? '—' }}</td>
                <td data-label="Tipo">
                  <span class="badge" :class="`badge-${person.type}`">{{ person.type_label }}</span>
                </td>
                <td data-label="Presenças">{{ person.attendances_count }}</td>
                <td data-label="Registo" class="faint">{{ formatDateTime(person.registered_at) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <AppPagination :meta="meta" @change="(p) => { filters.page = p; fetchPeople() }" />
      </section>

      <aside class="stack">
        <section class="card">
          <h2 class="card-title">Por tipo</h2>
          <SplitBar
            :parts="[
              { label: 'Membros', value: stats?.members ?? 0, color: 'var(--c-green)' },
              { label: 'Visitantes', value: stats?.visitors ?? 0, color: 'var(--c-yellow)' },
            ]"
          />
        </section>
        <section class="card">
          <h2 class="card-title">Por género</h2>
          <SplitBar
            :parts="[
              { label: 'Feminino', value: stats?.by_gender.female ?? 0, color: 'var(--c-red)' },
              { label: 'Masculino', value: stats?.by_gender.male ?? 0, color: 'var(--c-black)' },
            ]"
          />
        </section>
        <section class="card">
          <h2 class="card-title">Por turma</h2>
          <p v-if="stats && !stats.by_class_group.length" class="muted" style="margin: 0">Sem dados.</p>
          <button
            v-for="classGroup in stats?.by_class_group ?? []"
            :key="classGroup.id"
            class="class-row"
            :class="{ active: String(filters.class_group_id) === String(classGroup.id) }"
            :disabled="classGroup.id === null"
            @click="filters.class_group_id = String(filters.class_group_id) === String(classGroup.id) ? '' : classGroup.id"
          >
            <span class="class-name">{{ classGroup.name }}</span>
            <span class="class-bar"><span :style="{ width: `${(classGroup.total / maxClass) * 100}%` }" /></span>
            <strong>{{ classGroup.total }}</strong>
          </button>
        </section>
        <section class="card">
          <h2 class="card-title">Por zona / bairro</h2>
          <p v-if="stats && !stats.by_location.length" class="muted" style="margin: 0">Sem dados.</p>
          <div class="location-list">
            <button
              v-for="location in stats?.by_location ?? []"
              :key="location.id ?? 'none'"
              class="class-row"
              :class="{ active: String(filters.location_id) === String(location.id) }"
              :disabled="location.id === null"
              :title="`${location.name}: ${location.total} pessoa(s)`"
              @click="filters.location_id = String(filters.location_id) === String(location.id) ? '' : location.id"
            >
              <span class="class-name">{{ location.name }}</span>
              <span class="class-bar"><span :style="{ width: `${(location.total / maxLocation) * 100}%` }" /></span>
              <strong>{{ location.total }}</strong>
            </button>
          </div>
          <p v-if="selectedLocation" class="muted filter-note">
            A mostrar só quem vive em {{ selectedLocation.name }}. Clique de novo para limpar.
          </p>
        </section>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.crumbs { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 14px; font-size: 0.88rem; color: var(--c-text-faint); }
.crumbs a { color: var(--c-text-soft); text-decoration: none; font-weight: 500; }
.crumbs a:hover { color: var(--c-text); }
.crumbs span { color: var(--c-text); font-weight: 500; }
.eyebrow { margin: 0 0 4px; font-size: 0.76rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; color: var(--c-red); }
.stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-bottom: 22px; }
.location-list { max-height: 360px; overflow-y: auto; padding: 0 8px; margin: 0 -8px; }
.filter-note { margin: 10px 0 0; font-size: 0.8rem; }
.columns { display: grid; grid-template-columns: minmax(0, 1fr) 300px; gap: 18px; align-items: start; }
.class-row {
  width: 100%;
  display: grid;
  grid-template-columns: 1fr 70px 28px;
  align-items: center;
  gap: 10px;
  padding: 7px 8px;
  margin: 0 -8px;
  width: calc(100% + 16px);
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  font: inherit;
  font-size: 0.88rem;
  text-align: left;
  cursor: pointer;
}
.class-row:hover, .class-row.active { background: var(--c-muted-bg); }
.class-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.class-bar { height: 5px; border-radius: 999px; background: var(--c-muted-bg); overflow: hidden; }
.class-bar span { display: block; height: 100%; background: var(--c-black); }
.class-row strong { text-align: right; }
@media (max-width: 1100px) {
  .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .columns { grid-template-columns: 1fr; }
}
</style>
