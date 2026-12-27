<script setup>
import { onMounted, reactive, ref, watch } from 'vue'
import api, { cleanParams, parseError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatDate, formatPhone, todayIso } from '@/utils/format'
import { relationshipType, relationshipTypes } from '@/utils/relationship'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import AppPagination from '@/components/AppPagination.vue'
import EmptyState from '@/components/EmptyState.vue'
import FormField from '@/components/FormField.vue'
import PersonPicker from '@/components/PersonPicker.vue'
import StatCard from '@/components/StatCard.vue'

const auth = useAuthStore()
const toast = useToast()
const { confirm } = useConfirm()

const filters = reactive({ search: '', type: '', page: 1 })
const relationships = ref([])
const meta = ref(null)
const summary = ref(null)
const loading = ref(true)

async function fetchRelationships() {
  loading.value = true
  try {
    const { data } = await api.get('/relationships', { params: cleanParams({ ...filters, per_page: 20 }) })
    relationships.value = data.data
    meta.value = data.meta
    summary.value = data.summary
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loading.value = false
  }
}

function shareHint(type) {
  const { total = 0, [type]: count = 0 } = summary.value ?? {}
  return total ? `${Math.round((count / total) * 100)}% dos casais` : ''
}

let timer
watch(
  () => [filters.search, filters.type],
  () => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      filters.page = 1
      fetchRelationships()
    }, 300)
  },
)

onMounted(fetchRelationships)

/* --------------------------- Criar / editar --------------------------- */
const menParams = { gender: 'male', without_relationship: 1 }
const womenParams = { gender: 'female', without_relationship: 1 }

const modalOpen = ref(false)
const editing = ref(null)
const form = reactive({ type: 'wedding', man: null, woman: null, started_at: '' })
const errors = ref({})
const saving = ref(false)

// Escolher outra pessoa retira o erro da escolha anterior.
watch(() => form.man, () => delete errors.value.man_id)
watch(() => form.woman, () => delete errors.value.woman_id)

// A data pertence ao tipo: ao passar de noivos a casados, a do noivado não serve para o casamento.
function chooseType(type) {
  if (type === form.type) return
  form.type = type
  if (editing.value) form.started_at = type === editing.value.type ? (editing.value.started_at ?? '') : ''
}

function openForm(relationship = null) {
  editing.value = relationship
  Object.assign(form, {
    type: relationship?.type ?? 'wedding',
    man: relationship?.man ?? null,
    woman: relationship?.woman ?? null,
    started_at: relationship?.started_at ?? '',
  })
  errors.value = {}
  modalOpen.value = true
}

async function save() {
  saving.value = true
  errors.value = {}
  const payload = {
    type: form.type,
    man_id: form.man?.id ?? null,
    woman_id: form.woman?.id ?? null,
    started_at: form.started_at || null,
  }
  try {
    const { data } = editing.value
      ? await api.put(`/relationships/${editing.value.id}`, payload)
      : await api.post('/relationships', payload)
    toast.success(data.message)
    modalOpen.value = false
    fetchRelationships()
  } catch (error) {
    const parsed = parseError(error)
    errors.value = parsed.fieldErrors
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  } finally {
    saving.value = false
  }
}

async function remove(relationship) {
  const ok = await confirm({
    title: 'Eliminar relacionamento',
    message: `Eliminar o relacionamento de ${relationship.man.full_name} e ${relationship.woman.full_name}? As duas pessoas continuam registadas.`,
    confirmText: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    const { data } = await api.delete(`/relationships/${relationship.id}`)
    toast.success(data.message)
    modalOpen.value = false
    // Ao eliminar o último da página, recua uma página para não mostrar uma lista vazia.
    if (relationships.value.length === 1 && filters.page > 1) filters.page--
    fetchRelationships()
  } catch (error) {
    toast.error(parseError(error).message)
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Relacionamentos</h1>
        <p class="page-subtitle">Casados, noivos e casais que vivem maritalmente.</p>
      </div>
      <button class="btn btn-primary" @click="openForm()"><AppIcon name="plus" :size="16" /> Novo relacionamento</button>
    </div>

    <div class="stats">
      <StatCard label="Total de casais" :value="summary?.total" icon="people" :loading="loading && !summary" />
      <StatCard
        v-for="type in relationshipTypes"
        :key="type.value"
        :label="type.label"
        :value="summary?.[type.value]"
        :hint="shareHint(type.value)"
        :tone="type.tone"
        icon="rings"
        :loading="loading && !summary"
      />
    </div>

    <div class="toolbar">
      <div class="search-input" style="flex: 1">
        <AppIcon name="search" :size="16" />
        <input v-model="filters.search" class="input" placeholder="Nome ou número…" />
      </div>
      <div class="tabs">
        <button :class="{ active: !filters.type }" @click="filters.type = ''">Todos</button>
        <button
          v-for="type in relationshipTypes"
          :key="type.value"
          :class="{ active: filters.type === type.value }"
          @click="filters.type = type.value"
        >
          {{ type.label }}
        </button>
      </div>
      <span v-if="meta" class="faint">{{ meta.total }} {{ meta.total === 1 ? 'casal' : 'casais' }}</span>
    </div>

    <div v-if="loading && !relationships.length" class="stack">
      <div v-for="n in 5" :key="n" class="skeleton" style="height: 52px; border-radius: 10px" />
    </div>
    <div v-else-if="!relationships.length" class="card">
      <EmptyState
        icon="rings"
        :title="filters.search || filters.type ? 'Nenhum casal corresponde aos filtros' : 'Ainda não há relacionamentos'"
        :text="filters.search || filters.type ? '' : 'Registe um casal escolhendo duas pessoas já registadas.'"
      />
    </div>
    <div v-else class="table-wrap">
      <table class="table">
        <thead>
          <tr><th>Homem</th><th>Mulher</th><th>Tipo</th><th>Desde</th><th /></tr>
        </thead>
        <tbody>
          <tr v-for="relationship in relationships" :key="relationship.id" class="clickable" @click="openForm(relationship)">
            <td data-label="Homem">
              <div>
                <div class="cell-main">{{ relationship.man.full_name }}</div>
                <div class="cell-sub">{{ formatPhone(relationship.man.phone) }}</div>
              </div>
            </td>
            <td data-label="Mulher">
              <div>
                <div class="cell-main">{{ relationship.woman.full_name }}</div>
                <div class="cell-sub">{{ formatPhone(relationship.woman.phone) }}</div>
              </div>
            </td>
            <td data-label="Tipo"><span class="badge" :class="`badge-${relationship.type}`">{{ relationship.type_label }}</span></td>
            <td data-label="Desde">
              <div>
                <div>{{ formatDate(relationship.started_at) }}</div>
                <div v-if="relationship.duration" class="cell-sub">{{ relationship.duration }}</div>
              </div>
            </td>
            <td data-label="" class="actions"><AppIcon name="chevronRight" class="faint" /></td>
          </tr>
        </tbody>
      </table>
    </div>
    <AppPagination :meta="meta" @change="(p) => { filters.page = p; fetchRelationships() }" />

    <AppModal
      :open="modalOpen"
      :title="editing ? 'Editar relacionamento' : 'Novo relacionamento'"
      subtitle="Procure as pessoas; quem ainda não existir pode ser registado aqui."
      @close="modalOpen = false"
    >
      <form id="relationship-form" class="relationship-form" @submit.prevent="save">
        <FormField label="Tipo" :error="errors.type" required>
          <div class="tabs type-tabs">
            <button
              v-for="type in relationshipTypes"
              :key="type.value"
              type="button"
              :class="{ active: form.type === type.value }"
              @click="chooseType(type.value)"
            >
              {{ type.label }}
            </button>
          </div>
        </FormField>
        <FormField label="Homem" :error="errors.man_id" required>
          <PersonPicker v-model="form.man" :params="menParams" :has-error="Boolean(errors.man_id)" />
        </FormField>
        <FormField label="Mulher" :error="errors.woman_id" required>
          <PersonPicker v-model="form.woman" :params="womenParams" :has-error="Boolean(errors.woman_id)" />
        </FormField>
        <FormField :label="`${relationshipType(form.type).dateLabel} (opcional)`" :error="errors.started_at">
          <input
            v-model="form.started_at"
            type="date"
            class="input"
            :max="todayIso()"
            :class="{ 'has-error': errors.started_at }"
          />
        </FormField>
      </form>
      <template #footer>
        <button v-if="editing && auth.isAdmin" class="btn btn-danger-ghost" style="margin-right: auto" @click="remove(editing)">
          <AppIcon name="trash" :size="16" /> Eliminar
        </button>
        <button class="btn btn-ghost" @click="modalOpen = false">Cancelar</button>
        <button class="btn btn-primary" form="relationship-form" :disabled="saving">
          {{ saving ? 'A guardar…' : editing ? 'Guardar' : 'Registar' }}
        </button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-bottom: 22px; }
@media (max-width: 1100px) { .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
/* Altura mínima para a lista de sugestões caber dentro do modal. */
.relationship-form { display: grid; gap: 16px; align-content: start; min-height: 460px; }
.type-tabs { display: flex; width: 100%; }
.type-tabs button { flex: 1; }
@media (max-width: 640px) {
  .toolbar .tabs { display: flex; width: 100%; }
  .toolbar .tabs button { flex: 1 1 auto; padding-inline: 6px; }
}
</style>
