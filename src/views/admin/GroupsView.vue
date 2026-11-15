<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import api, { cleanParams, parseError } from '@/services/api'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatPhone } from '@/utils/format'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import AppPagination from '@/components/AppPagination.vue'
import EmptyState from '@/components/EmptyState.vue'
import FormField from '@/components/FormField.vue'
import MultiPicker from '@/components/MultiPicker.vue'

const toast = useToast()
const { confirm } = useConfirm()

const filters = reactive({ search: '', is_active: '', page: 1 })
const groups = ref([])
const meta = ref(null)
const loading = ref(true)

const allUsers = ref([])
const allPrograms = ref([])

async function fetchGroups() {
  loading.value = true
  try {
    const { data } = await api.get('/groups', { params: cleanParams({ ...filters, per_page: 20 }) })
    groups.value = data.data
    meta.value = data.meta
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loading.value = false
  }
}

async function fetchOptions() {
  const [users, programs] = await Promise.all([
    api.get('/users', { params: { per_page: 100 } }),
    api.get('/programs', { params: { per_page: 100 } }),
  ])
  allUsers.value = users.data.data
  allPrograms.value = programs.data.data
}

let timer
watch(
  () => [filters.search, filters.is_active],
  () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      filters.page = 1
      fetchGroups()
    }, 300)
  },
)
onMounted(() => {
  fetchGroups()
  fetchOptions()
})

const userOptions = computed(() =>
  allUsers.value.map((user) => ({
    id: user.id,
    label: `${user.name} ${user.lastname}`,
    sub: `${user.role_label} · ${formatPhone(user.phone)}${user.is_active ? '' : ' · inactivo'}`,
  })),
)
const programOptions = computed(() =>
  allPrograms.value.map((program) => ({ id: program.id, label: program.name, sub: program.is_active ? '' : 'Inactivo' })),
)

const modalOpen = ref(false)
const editing = ref(null)
const tab = ref('details')
const form = reactive({ name: '', description: '', is_active: true, user_ids: [], program_ids: [] })
const errors = ref({})
const saving = ref(false)

function openCreate() {
  editing.value = null
  tab.value = 'details'
  Object.assign(form, { name: '', description: '', is_active: true, user_ids: [], program_ids: [] })
  errors.value = {}
  modalOpen.value = true
}

function openEdit(group) {
  editing.value = group
  tab.value = 'details'
  Object.assign(form, {
    name: group.name,
    description: group.description ?? '',
    is_active: group.is_active,
    user_ids: (group.users ?? []).map((user) => user.id),
    program_ids: (group.programs ?? []).map((program) => program.id),
  })
  errors.value = {}
  modalOpen.value = true
}

async function save() {
  saving.value = true
  errors.value = {}
  try {
    const { data } = editing.value
      ? await api.put(`/groups/${editing.value.id}`, form)
      : await api.post('/groups', form)
    toast.success(data.message)
    modalOpen.value = false
    fetchGroups()
  } catch (error) {
    const parsed = parseError(error)
    errors.value = parsed.fieldErrors
    if (parsed.fieldErrors.name) tab.value = 'details'
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  } finally {
    saving.value = false
  }
}

async function remove(group) {
  const ok = await confirm({
    title: 'Eliminar grupo',
    message: `Eliminar "${group.name}"? Os obreiros perdem o acesso aos programas deste grupo.`,
    confirmText: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    const { data } = await api.delete(`/groups/${group.id}`)
    toast.success(data.message)
    modalOpen.value = false
    fetchGroups()
  } catch (error) {
    toast.error(parseError(error).message)
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Grupos</h1>
        <p class="page-subtitle">Os obreiros de um grupo têm acesso aos cultos dos programas desse grupo.</p>
      </div>
      <button class="btn btn-primary" @click="openCreate"><AppIcon name="plus" :size="16" /> Novo grupo</button>
    </div>

    <div class="toolbar">
      <div class="search-input" style="flex: 1">
        <AppIcon name="search" :size="16" />
        <input v-model="filters.search" class="input" placeholder="Procurar grupo…" />
      </div>
      <div class="tabs">
        <button :class="{ active: filters.is_active === '' }" @click="filters.is_active = ''">Todos</button>
        <button :class="{ active: filters.is_active === 'true' }" @click="filters.is_active = 'true'">Activos</button>
        <button :class="{ active: filters.is_active === 'false' }" @click="filters.is_active = 'false'">Inactivos</button>
      </div>
    </div>

    <div v-if="loading && !groups.length" class="skeleton" style="height: 160px" />
    <div v-else-if="!groups.length" class="card">
      <EmptyState icon="group" title="Sem grupos" text="Crie um grupo, junte obreiros e associe-lhe programas." />
    </div>
    <div v-else class="group-grid">
      <article v-for="group in groups" :key="group.id" class="card group-card" @click="openEdit(group)">
        <div class="row">
          <h2 class="group-name">{{ group.name }}</h2>
          <span class="spacer" />
          <span class="badge" :class="group.is_active ? 'badge-active' : 'badge-inactive'">{{ group.is_active ? 'Activo' : 'Inactivo' }}</span>
        </div>
        <p v-if="group.description" class="muted group-desc">{{ group.description }}</p>

        <p class="label">Programas</p>
        <div class="row" style="gap: 6px">
          <span v-for="program in group.programs" :key="program.id" class="chip">{{ program.name }}</span>
          <span v-if="!group.programs?.length" class="faint">Nenhum programa</span>
        </div>

        <p class="label">Obreiros ({{ group.users_count }})</p>
        <div class="avatars">
          <span v-for="user in (group.users ?? []).slice(0, 6)" :key="user.id" class="avatar" :title="`${user.name} ${user.lastname}`">
            {{ user.name[0] }}{{ user.lastname[0] }}
          </span>
          <span v-if="group.users_count > 6" class="avatar more">+{{ group.users_count - 6 }}</span>
          <span v-if="!group.users_count" class="faint">Nenhum obreiro</span>
        </div>
      </article>
    </div>
    <AppPagination :meta="meta" @change="(p) => { filters.page = p; fetchGroups() }" />

    <AppModal :open="modalOpen" :title="editing ? editing.name : 'Novo grupo'" width="600px" @close="modalOpen = false">
      <div class="tabs" style="margin-bottom: 16px">
        <button type="button" :class="{ active: tab === 'details' }" @click="tab = 'details'">Dados</button>
        <button type="button" :class="{ active: tab === 'users' }" @click="tab = 'users'">Obreiros ({{ form.user_ids.length }})</button>
        <button type="button" :class="{ active: tab === 'programs' }" @click="tab = 'programs'">Programas ({{ form.program_ids.length }})</button>
      </div>

      <form id="group-form" @submit.prevent="save">
        <div v-show="tab === 'details'" class="stack">
          <FormField label="Nome" :error="errors.name" required>
            <input v-model="form.name" class="input" :class="{ 'has-error': errors.name }" placeholder="Ex.: Grupo de Intercessão" />
          </FormField>
          <FormField label="Descrição" :error="errors.description">
            <textarea v-model="form.description" class="textarea" placeholder="Opcional" />
          </FormField>
          <label class="check"><input v-model="form.is_active" type="checkbox" /> Grupo activo (um grupo inactivo não dá acesso)</label>
        </div>
        <div v-show="tab === 'users'">
          <MultiPicker v-model="form.user_ids" :options="userOptions" placeholder="Procurar utilizador…" empty-text="Sem utilizadores." />
        </div>
        <div v-show="tab === 'programs'">
          <MultiPicker v-model="form.program_ids" :options="programOptions" placeholder="Procurar programa…" empty-text="Sem programas." />
        </div>
      </form>

      <template #footer>
        <button v-if="editing" class="btn btn-danger-ghost" style="margin-right: auto" @click="remove(editing)">
          <AppIcon name="trash" :size="16" /> Eliminar
        </button>
        <button class="btn btn-ghost" @click="modalOpen = false">Cancelar</button>
        <button class="btn btn-primary" form="group-form" :disabled="saving">Guardar</button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.group-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 14px; }
.group-card { cursor: pointer; transition: border-color 0.15s, box-shadow 0.15s; }
.group-card:hover { border-color: #d3d6db; box-shadow: var(--shadow-sm); }
.group-name { font-size: 1.02rem; }
.group-desc { font-size: 0.86rem; margin: 6px 0 0; }
.label { margin: 16px 0 6px; font-size: 0.74rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: var(--c-text-faint); }
.avatars { display: flex; align-items: center; }
.avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: 2px solid #fff;
  margin-left: -6px;
  background: var(--c-black);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 0.72rem;
  font-weight: 600;
}
.avatar:first-child { margin-left: 0; }
.avatar.more { background: var(--c-muted-bg); color: var(--c-text-soft); }
</style>
