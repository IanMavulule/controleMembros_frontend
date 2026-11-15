<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import api, { cleanParams, parseError } from '@/services/api'
import { useLookups } from '@/composables/useLookups'
import { useToast } from '@/composables/useToast'
import { formatDate, monthShort, nowTime, todayIso } from '@/utils/format'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import AppPagination from '@/components/AppPagination.vue'
import EmptyState from '@/components/EmptyState.vue'
import ExportButton from '@/components/ExportButton.vue'
import WorshipForm from '@/components/WorshipForm.vue'

const router = useRouter()
const toast = useToast()
const { lookups, load } = useLookups()

const filters = reactive({ search: '', program_id: '', date_from: '', date_to: '', page: 1 })
const worships = ref([])
const meta = ref(null)
const loading = ref(true)

async function fetchWorships() {
  loading.value = true
  try {
    const { data } = await api.get('/worships', { params: cleanParams({ ...filters, per_page: 15 }) })
    worships.value = data.data
    meta.value = data.meta
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loading.value = false
  }
}

let searchTimer
watch(
  () => [filters.search, filters.program_id, filters.date_from, filters.date_to],
  () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      filters.page = 1
      fetchWorships()
    }, 300)
  },
)

onMounted(() => {
  load('programs')
  fetchWorships()
})

function changePage(page) {
  filters.page = page
  fetchWorships()
}

/* ------------------------------ Criar culto ------------------------------ */
const createOpen = ref(false)
const form = reactive({})
const errors = ref({})
const saving = ref(false)

function openCreate() {
  Object.assign(form, {
    program_id: lookups.programs.length === 1 ? lookups.programs[0].id : null,
    name: '',
    title: '',
    date: todayIso(),
    start_time: nowTime(),
  })
  errors.value = {}
  createOpen.value = true
}

async function create() {
  saving.value = true
  errors.value = {}
  try {
    const { data } = await api.post('/worships', form)
    toast.success(data.message)
    createOpen.value = false
    router.push({ name: 'worship', params: { id: data.data.id } })
  } catch (error) {
    const parsed = parseError(error)
    errors.value = parsed.fieldErrors
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Cultos</h1>
        <p class="page-subtitle">Crie o culto do dia e registe quem esteve presente.</p>
      </div>
      <div class="row">
        <ExportButton
          url="/exports/worships"
          :params="{ search: filters.search, program_id: filters.program_id, date_from: filters.date_from, date_to: filters.date_to }"
        />
        <button class="btn btn-primary" @click="openCreate">
          <AppIcon name="plus" :size="16" /> Novo culto
        </button>
      </div>
    </div>

    <div class="toolbar">
      <div class="search-input" style="flex: 1">
        <AppIcon name="search" :size="16" />
        <input v-model="filters.search" class="input" placeholder="Procurar por nome ou tema…" />
      </div>
      <select v-model="filters.program_id" class="select">
        <option value="">Todos os programas</option>
        <option v-for="program in lookups.programs" :key="program.id" :value="program.id">{{ program.name }}</option>
      </select>
      <input v-model="filters.date_from" type="date" class="input" style="width: auto" title="Desde" />
      <input v-model="filters.date_to" type="date" class="input" style="width: auto" title="Até" />
    </div>

    <div v-if="loading" class="stack">
      <div v-for="n in 4" :key="n" class="skeleton" style="height: 64px; border-radius: 12px" />
    </div>

    <div v-else-if="!worships.length" class="card">
      <EmptyState icon="church" title="Nenhum culto encontrado" text="Crie um culto para começar a registar presenças.">
        <button class="btn btn-primary" @click="openCreate"><AppIcon name="plus" :size="16" /> Novo culto</button>
      </EmptyState>
    </div>

    <div v-else class="worship-list">
      <RouterLink
        v-for="worship in worships"
        :key="worship.id"
        :to="{ name: 'worship', params: { id: worship.id } }"
        class="worship-item"
      >
        <div class="date-box">
          <strong>{{ worship.date.slice(8, 10) }}</strong>
          <span>{{ monthShort(worship.date) }}</span>
        </div>
        <div class="worship-main">
          <strong>{{ worship.name }}</strong>
          <span>{{ worship.title || 'Sem tema' }}</span>
        </div>
        <div class="worship-meta">
          <span class="chip"><AppIcon name="layers" :size="13" /> {{ worship.program?.name }}</span>
          <span class="chip">
            <AppIcon name="clock" :size="13" />
            {{ worship.start_time }}{{ worship.end_time ? ` – ${worship.end_time}` : '' }}
          </span>
          <span class="badge" :class="worship.end_time ? 'badge-done' : 'badge-open'">
            {{ worship.end_time ? 'Finalizado' : 'Em curso' }}
          </span>
        </div>
        <AppIcon name="chevronRight" class="arrow" />
      </RouterLink>
    </div>

    <AppPagination :meta="meta" @change="changePage" />

    <AppModal :open="createOpen" title="Novo culto" subtitle="A hora de fim é registada quando o culto terminar." @close="createOpen = false">
      <form id="create-worship" @submit.prevent="create">
        <WorshipForm :form="form" :errors="errors" />
        <p v-if="!lookups.programs.length" class="alert alert-warning" style="margin: 14px 0 0">
          Não tem programas disponíveis. Peça ao administrador para associar o seu grupo a um programa.
        </p>
      </form>
      <template #footer>
        <button class="btn btn-ghost" @click="createOpen = false">Cancelar</button>
        <button class="btn btn-primary" form="create-worship" :disabled="saving">
          {{ saving ? 'A criar…' : 'Criar e registar presenças' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.worship-list { display: flex; flex-direction: column; gap: 10px; }
.worship-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 14px 16px;
  background: #fff;
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  text-decoration: none;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.worship-item:hover { border-color: #d3d6db; box-shadow: var(--shadow-sm); }
.date-box {
  width: 52px;
  flex-shrink: 0;
  text-align: center;
  background: var(--c-muted-bg);
  border-radius: var(--radius);
  padding: 6px 0;
}
.date-box strong { display: block; font-size: 1.15rem; line-height: 1.2; }
.date-box span { font-size: 0.72rem; text-transform: uppercase; color: var(--c-text-faint); font-weight: 600; }
.worship-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.worship-main strong { font-size: 0.98rem; }
.worship-main span { font-size: 0.85rem; color: var(--c-text-faint); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.worship-meta { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; justify-content: flex-end; }
.arrow { color: var(--c-text-faint); flex-shrink: 0; }

@media (max-width: 760px) {
  .worship-item { flex-wrap: wrap; gap: 12px; }
  .worship-meta { width: 100%; justify-content: flex-start; padding-left: 68px; }
  .arrow { display: none; }
}
</style>
