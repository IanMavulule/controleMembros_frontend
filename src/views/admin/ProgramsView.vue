<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import api, { cleanParams, parseError } from '@/services/api'
import { useLookups } from '@/composables/useLookups'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import AppPagination from '@/components/AppPagination.vue'
import EmptyState from '@/components/EmptyState.vue'
import FormField from '@/components/FormField.vue'

const toast = useToast()
const { confirm } = useConfirm()
const { refresh } = useLookups()

const filters = reactive({ search: '', is_active: '', page: 1 })
const programs = ref([])
const meta = ref(null)
const loading = ref(true)

async function fetchPrograms() {
  loading.value = true
  try {
    const { data } = await api.get('/programs', { params: cleanParams({ ...filters, per_page: 20 }) })
    programs.value = data.data
    meta.value = data.meta
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loading.value = false
  }
}

let timer
watch(
  () => [filters.search, filters.is_active],
  () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      filters.page = 1
      fetchPrograms()
    }, 300)
  },
)
onMounted(fetchPrograms)

const modalOpen = ref(false)
const editing = ref(null)
const form = reactive({ name: '', description: '', is_active: true })
const errors = ref({})
const saving = ref(false)

function openCreate() {
  editing.value = null
  Object.assign(form, { name: '', description: '', is_active: true })
  errors.value = {}
  modalOpen.value = true
}

function openEdit(program) {
  editing.value = program
  Object.assign(form, { name: program.name, description: program.description ?? '', is_active: program.is_active })
  errors.value = {}
  modalOpen.value = true
}

async function save() {
  saving.value = true
  errors.value = {}
  try {
    const { data } = editing.value
      ? await api.put(`/programs/${editing.value.id}`, form)
      : await api.post('/programs', form)
    toast.success(data.message)
    modalOpen.value = false
    fetchPrograms()
    refresh('programs')
  } catch (error) {
    const parsed = parseError(error)
    errors.value = parsed.fieldErrors
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  } finally {
    saving.value = false
  }
}

async function remove(program) {
  const ok = await confirm({
    title: 'Eliminar programa',
    message: `Eliminar "${program.name}"? Programas com cultos não podem ser eliminados — desactive-os.`,
    confirmText: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    const { data } = await api.delete(`/programs/${program.id}`)
    toast.success(data.message)
    modalOpen.value = false
    fetchPrograms()
    refresh('programs')
  } catch (error) {
    toast.error(parseError(error).message)
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Programas</h1>
        <p class="page-subtitle">Os cultos pertencem a um programa. Os obreiros vêem os programas dos seus grupos.</p>
      </div>
      <button class="btn btn-primary" @click="openCreate"><AppIcon name="plus" :size="16" /> Novo programa</button>
    </div>

    <div class="toolbar">
      <div class="search-input" style="flex: 1">
        <AppIcon name="search" :size="16" />
        <input v-model="filters.search" class="input" placeholder="Procurar programa…" />
      </div>
      <div class="tabs">
        <button :class="{ active: filters.is_active === '' }" @click="filters.is_active = ''">Todos</button>
        <button :class="{ active: filters.is_active === 'true' }" @click="filters.is_active = 'true'">Activos</button>
        <button :class="{ active: filters.is_active === 'false' }" @click="filters.is_active = 'false'">Inactivos</button>
      </div>
    </div>

    <div v-if="loading && !programs.length" class="skeleton" style="height: 160px" />
    <div v-else-if="!programs.length" class="card">
      <EmptyState icon="layers" title="Sem programas" text="Crie o primeiro programa, por exemplo “Culto de Domingo”." />
    </div>
    <div v-else class="table-wrap">
      <table class="table">
        <thead><tr><th>Programa</th><th>Código</th><th>Estado</th><th /></tr></thead>
        <tbody>
          <tr v-for="program in programs" :key="program.id" class="clickable" @click="openEdit(program)">
            <td data-label="Programa">
              <div>
                <div class="cell-main">{{ program.name }}</div>
                <div v-if="program.description" class="cell-sub">{{ program.description }}</div>
              </div>
            </td>
            <td data-label="Código"><span class="chip">{{ program.code }}</span></td>
            <td data-label="Estado">
              <span class="badge" :class="program.is_active ? 'badge-active' : 'badge-inactive'">{{ program.is_active ? 'Activo' : 'Inactivo' }}</span>
            </td>
            <td data-label="" class="actions">
              <RouterLink :to="{ name: 'dashboard-program', params: { id: program.id } }" class="btn btn-ghost btn-sm" @click.stop>
                Estatísticas
              </RouterLink>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <AppPagination :meta="meta" @change="(p) => { filters.page = p; fetchPrograms() }" />

    <AppModal :open="modalOpen" :title="editing ? 'Editar programa' : 'Novo programa'" @close="modalOpen = false">
      <form id="program-form" class="stack" @submit.prevent="save">
        <FormField label="Nome" :error="errors.name" hint="Espaços, maiúsculas e acentos não contam para nomes repetidos." required>
          <input v-model="form.name" class="input" :class="{ 'has-error': errors.name }" placeholder="Ex.: Mesa Profética" />
        </FormField>
        <FormField label="Descrição" :error="errors.description">
          <textarea v-model="form.description" class="textarea" placeholder="Opcional" />
        </FormField>
        <label class="check"><input v-model="form.is_active" type="checkbox" /> Programa activo</label>
      </form>
      <template #footer>
        <button v-if="editing" class="btn btn-danger-ghost" style="margin-right: auto" @click="remove(editing)">
          <AppIcon name="trash" :size="16" /> Eliminar
        </button>
        <button class="btn btn-ghost" @click="modalOpen = false">Cancelar</button>
        <button class="btn btn-primary" form="program-form" :disabled="saving">Guardar</button>
      </template>
    </AppModal>
  </div>
</template>
