<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import api, { cleanParams, parseError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatPhone } from '@/utils/format'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import AppPagination from '@/components/AppPagination.vue'
import EmptyState from '@/components/EmptyState.vue'
import FormField from '@/components/FormField.vue'
import MultiPicker from '@/components/MultiPicker.vue'

const auth = useAuthStore()
const toast = useToast()
const { confirm } = useConfirm()

const filters = reactive({ search: '', role: '', page: 1 })
const users = ref([])
const meta = ref(null)
const loading = ref(true)
const allGroups = ref([])

async function fetchUsers() {
  loading.value = true
  try {
    const { data } = await api.get('/users', { params: cleanParams({ ...filters, per_page: 20 }) })
    users.value = data.data
    meta.value = data.meta
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loading.value = false
  }
}

let timer
watch(
  () => [filters.search, filters.role],
  () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      filters.page = 1
      fetchUsers()
    }, 300)
  },
)
onMounted(async () => {
  fetchUsers()
  const { data } = await api.get('/groups', { params: { per_page: 100 } })
  allGroups.value = data.data
})

/* ------------------------------ Criar / editar ------------------------------ */
const modalOpen = ref(false)
const editing = ref(null)
const form = reactive({ name: '', lastname: '', phone: '', email: '', role: 'worker', is_active: true })
const groupIds = ref([])
const errors = ref({})
const saving = ref(false)
const credentials = ref(null)

function openCreate() {
  editing.value = null
  Object.assign(form, { name: '', lastname: '', phone: '', email: '', role: 'worker', is_active: true })
  groupIds.value = []
  errors.value = {}
  modalOpen.value = true
}

function openEdit(user) {
  editing.value = user
  Object.assign(form, {
    name: user.name,
    lastname: user.lastname,
    phone: user.phone,
    email: user.email,
    role: user.role,
    is_active: user.is_active,
  })
  groupIds.value = allGroups.value.filter((group) => (group.users ?? []).some((member) => member.id === user.id)).map((group) => group.id)
  errors.value = {}
  modalOpen.value = true
}

async function save() {
  saving.value = true
  errors.value = {}
  try {
    let response
    if (editing.value) {
      response = await api.put(`/users/${editing.value.id}`, form)
      await api.put(`/users/${editing.value.id}/groups`, { group_ids: groupIds.value })
    } else {
      const { is_active, ...payload } = form
      response = await api.post('/users', payload)
      if (groupIds.value.length) {
        await api.put(`/users/${response.data.data.id}/groups`, { group_ids: groupIds.value })
      }
      if (response.data.credentials) credentials.value = response.data.credentials
      if (response.data.warning) toast.error(response.data.warning)
    }
    toast.success(response.data.message)
    modalOpen.value = false
    fetchUsers()
    const { data } = await api.get('/groups', { params: { per_page: 100 } })
    allGroups.value = data.data
  } catch (error) {
    const parsed = parseError(error)
    errors.value = parsed.fieldErrors
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  } finally {
    saving.value = false
  }
}

async function remove(user) {
  const ok = await confirm({
    title: 'Eliminar utilizador',
    message: `Eliminar ${user.name} ${user.lastname}? Prefira desactivar se a pessoa só deixou de servir.`,
    confirmText: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    const { data } = await api.delete(`/users/${user.id}`)
    toast.success(data.message)
    modalOpen.value = false
    fetchUsers()
  } catch (error) {
    toast.error(parseError(error).message)
  }
}

/* --------------------------- Redefinir password --------------------------- */
const resetOpen = ref(false)
const resetForm = reactive({ password: '', password_confirmation: '' })
const resetErrors = ref({})

function openReset() {
  Object.assign(resetForm, { password: '', password_confirmation: '' })
  resetErrors.value = {}
  resetOpen.value = true
}

async function resetPassword() {
  resetErrors.value = {}
  try {
    const { data } = await api.patch(`/users/${editing.value.id}/reset-password`, resetForm)
    toast.success(data.message)
    resetOpen.value = false
  } catch (error) {
    const parsed = parseError(error)
    resetErrors.value = parsed.fieldErrors
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Utilizadores</h1>
        <p class="page-subtitle">Administradores têm acesso total; obreiros só aos programas dos seus grupos.</p>
      </div>
      <button class="btn btn-primary" @click="openCreate"><AppIcon name="userPlus" :size="16" /> Novo utilizador</button>
    </div>

    <div class="toolbar">
      <div class="search-input" style="flex: 1">
        <AppIcon name="search" :size="16" />
        <input v-model="filters.search" class="input" placeholder="Nome, email ou código…" />
      </div>
      <div class="tabs">
        <button :class="{ active: !filters.role }" @click="filters.role = ''">Todos</button>
        <button :class="{ active: filters.role === 'admin' }" @click="filters.role = 'admin'">Administradores</button>
        <button :class="{ active: filters.role === 'worker' }" @click="filters.role = 'worker'">Obreiros</button>
      </div>
    </div>

    <div v-if="loading && !users.length" class="skeleton" style="height: 160px" />
    <div v-else-if="!users.length" class="card"><EmptyState icon="shield" title="Sem utilizadores" /></div>
    <div v-else class="table-wrap">
      <table class="table">
        <thead><tr><th>Utilizador</th><th>Celular</th><th>Perfil</th><th>Estado</th><th /></tr></thead>
        <tbody>
          <tr v-for="user in users" :key="user.id" class="clickable" @click="openEdit(user)">
            <td data-label="Utilizador">
              <div>
                <div class="cell-main">{{ user.name }} {{ user.lastname }}<span v-if="user.id === auth.user?.id" class="faint"> (você)</span></div>
                <div class="cell-sub">{{ user.user_code }} · {{ user.email }}</div>
              </div>
            </td>
            <td data-label="Celular">{{ formatPhone(user.phone) }}</td>
            <td data-label="Perfil">
              <span class="badge" :class="user.role === 'admin' ? 'badge-admin' : 'badge-worker'">{{ user.role_label }}</span>
            </td>
            <td data-label="Estado">
              <span class="badge" :class="user.is_active ? 'badge-active' : 'badge-inactive'">{{ user.is_active ? 'Activo' : 'Inactivo' }}</span>
            </td>
            <td data-label="" class="actions"><AppIcon name="chevronRight" class="faint" /></td>
          </tr>
        </tbody>
      </table>
    </div>
    <AppPagination :meta="meta" @change="(p) => { filters.page = p; fetchUsers() }" />

    <AppModal
      :open="modalOpen"
      :title="editing ? `${editing.name} ${editing.lastname}` : 'Novo utilizador'"
      :subtitle="editing ? editing.user_code : 'A password é gerada e enviada por email.'"
      width="620px"
      @close="modalOpen = false"
    >
      <form id="user-form" class="stack" @submit.prevent="save">
        <div class="grid-2">
          <FormField label="Nome" :error="errors.name" required>
            <input v-model="form.name" class="input" :class="{ 'has-error': errors.name }" />
          </FormField>
          <FormField label="Apelido" :error="errors.lastname" required>
            <input v-model="form.lastname" class="input" :class="{ 'has-error': errors.lastname }" />
          </FormField>
          <FormField label="Celular (login)" :error="errors.phone" required>
            <input v-model="form.phone" class="input" inputmode="tel" placeholder="+258 8X XXX XXXX" :class="{ 'has-error': errors.phone }" />
          </FormField>
          <FormField label="Email" :error="errors.email" required>
            <input v-model="form.email" type="email" class="input" :class="{ 'has-error': errors.email }" />
          </FormField>
          <FormField label="Perfil" :error="errors.role" required>
            <select v-model="form.role" class="select" :disabled="editing?.id === auth.user?.id">
              <option value="worker">Obreiro</option>
              <option value="admin">Administrador</option>
            </select>
          </FormField>
          <FormField v-if="editing" label="Estado">
            <label class="check" style="height: 46px">
              <input v-model="form.is_active" type="checkbox" :disabled="editing.id === auth.user?.id" /> Conta activa
            </label>
          </FormField>
        </div>
        <FormField v-if="form.role === 'worker'" label="Grupos" hint="Dão acesso aos cultos dos programas destes grupos.">
          <MultiPicker
            v-model="groupIds"
            :options="allGroups.map((group) => ({ id: group.id, label: group.name, sub: (group.programs ?? []).map((p) => p.name).join(', ') }))"
            placeholder="Procurar grupo…"
            empty-text="Sem grupos. Crie-os em Administração → Grupos."
          />
        </FormField>
      </form>
      <template #footer>
        <template v-if="editing && editing.id !== auth.user?.id">
          <button class="btn btn-danger-ghost" @click="remove(editing)"><AppIcon name="trash" :size="16" /></button>
          <button class="btn btn-ghost" style="margin-right: auto" @click="openReset"><AppIcon name="key" :size="16" /> Password</button>
        </template>
        <button class="btn btn-ghost" @click="modalOpen = false">Cancelar</button>
        <button class="btn btn-primary" form="user-form" :disabled="saving">{{ saving ? 'A guardar…' : 'Guardar' }}</button>
      </template>
    </AppModal>

    <AppModal :open="resetOpen" title="Redefinir password" :subtitle="editing ? `${editing.name} terá de iniciar sessão novamente.` : ''" width="420px" @close="resetOpen = false">
      <form id="reset-form" class="stack" @submit.prevent="resetPassword">
        <FormField label="Nova password" :error="resetErrors.password" hint="Mínimo 8 caracteres, maiúsculas, minúsculas e números.">
          <input v-model="resetForm.password" type="password" class="input" autocomplete="new-password" />
        </FormField>
        <FormField label="Confirmar password">
          <input v-model="resetForm.password_confirmation" type="password" class="input" autocomplete="new-password" />
        </FormField>
      </form>
      <template #footer>
        <button class="btn btn-ghost" @click="resetOpen = false">Cancelar</button>
        <button class="btn btn-primary" form="reset-form">Redefinir</button>
      </template>
    </AppModal>

    <AppModal :open="Boolean(credentials)" title="Credenciais de teste" subtitle="Só visível em ambiente local com SHOW_TEST_CREDENTIALS activo." width="420px" @close="credentials = null">
      <div class="stack">
        <div><span class="faint">Celular</span><div class="cell-main">{{ formatPhone(credentials?.phone) }}</div></div>
        <div><span class="faint">Password</span><div class="cell-main" style="font-family: monospace">{{ credentials?.password }}</div></div>
      </div>
      <template #footer><button class="btn btn-primary" @click="credentials = null">Fechar</button></template>
    </AppModal>
  </div>
</template>
