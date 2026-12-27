<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import api, { cleanParams, parseError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useLookups } from '@/composables/useLookups'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatDate, formatPhone } from '@/utils/format'
import { emptyPersonForm, personToForm } from '@/utils/person'
import { relationshipPhrase } from '@/utils/relationship'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import AppPagination from '@/components/AppPagination.vue'
import EmptyState from '@/components/EmptyState.vue'
import ExportButton from '@/components/ExportButton.vue'
import PersonFields from '@/components/PersonFields.vue'
import RelationshipDetailsModal from '@/components/RelationshipDetailsModal.vue'
import { waitForPendingSaves } from '@/composables/usePendingSaves'

const route = useRoute()
const auth = useAuthStore()
const toast = useToast()
const { confirm } = useConfirm()
const { lookups, load } = useLookups()

const filters = reactive({
  search: '',
  type: route.query.type ?? '',
  gender: '',
  class_group_id: '',
  location_id: '',
  page: 1,
})
const people = ref([])
const meta = ref(null)
const loading = ref(true)

async function fetchPeople() {
  loading.value = true
  try {
    const { data } = await api.get('/people', { params: cleanParams({ ...filters, per_page: 20 }) })
    people.value = data.data
    meta.value = data.meta
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loading.value = false
  }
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
  load('classGroups', 'locations')
  fetchPeople()
})

const hasFilters = computed(() => filters.search || filters.type || filters.gender || filters.class_group_id || filters.location_id)
function clearFilters() {
  Object.assign(filters, { search: '', type: '', gender: '', class_group_id: '', location_id: '' })
}

const viewingRelationshipId = ref(null)

/* --------------------------- Criar / editar --------------------------- */
const modalOpen = ref(false)
const editing = ref(null)
const form = reactive({ ...emptyPersonForm(), type: 'visitor' })
const errors = ref({})
const saving = ref(false)
const switchedFromCreate = ref(false)

function openCreate() {
  editing.value = null
  switchedFromCreate.value = false
  Object.assign(form, { ...emptyPersonForm(), type: 'visitor' })
  errors.value = {}
  modalOpen.value = true
}

function openEdit(person, fromCreate = false) {
  editing.value = person
  switchedFromCreate.value = fromCreate
  Object.assign(form, { ...personToForm(person), type: person.type })
  errors.value = {}
  modalOpen.value = true
}

// Ao criar, escolher alguém da lista de sugestões abre essa pessoa para edição.
function onSelectExisting(person) {
  openEdit(person, true)
}

async function save() {
  saving.value = true
  errors.value = {}
  await waitForPendingSaves()
  const payload = { ...form }
  try {
    const { data } = editing.value
      ? await api.put(`/people/${editing.value.id}`, payload)
      : await api.post('/people', payload)
    toast.success(data.message)
    modalOpen.value = false
    fetchPeople()
  } catch (error) {
    const parsed = parseError(error)
    errors.value = parsed.fieldErrors
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  } finally {
    saving.value = false
  }
}

async function remove(person) {
  const ok = await confirm({
    title: 'Eliminar pessoa',
    message: person.relationship
      ? `Eliminar ${person.full_name}? As presenças e o relacionamento com ${person.relationship.partner.full_name} também serão eliminados.`
      : `Eliminar ${person.full_name}? As presenças desta pessoa também serão eliminadas.`,
    confirmText: 'Eliminar',
    danger: true,
  })
  if (!ok) return
  try {
    const { data } = await api.delete(`/people/${person.id}`)
    toast.success(data.message)
    modalOpen.value = false
    fetchPeople()
  } catch (error) {
    toast.error(parseError(error).message)
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Pessoas</h1>
        <p class="page-subtitle">Membros, visitantes e obreiros. Um visitante passa a membro ao 5.º culto.</p>
      </div>
      <div class="row">
        <ExportButton
          url="/exports/people"
          :params="{
            search: filters.search,
            type: filters.type,
            gender: filters.gender,
            class_group_id: filters.class_group_id,
            location_id: filters.location_id,
          }"
        />
        <button class="btn btn-primary" @click="openCreate"><AppIcon name="userPlus" :size="16" /> Nova pessoa</button>
      </div>
    </div>

    <div class="toolbar">
      <div class="search-input" style="flex: 1">
        <AppIcon name="search" :size="16" />
        <input v-model="filters.search" class="input" placeholder="Nome ou número…" />
      </div>
      <div class="tabs">
        <button :class="{ active: !filters.type }" @click="filters.type = ''">Todos</button>
        <button :class="{ active: filters.type === 'member' }" @click="filters.type = 'member'">Membros</button>
        <button :class="{ active: filters.type === 'visitor' }" @click="filters.type = 'visitor'">Visitantes</button>
        <button :class="{ active: filters.type === 'obreiro' }" @click="filters.type = 'obreiro'">Obreiros</button>
      </div>
    </div>
    <div class="toolbar">
      <select v-model="filters.class_group_id" class="select">
        <option value="">Todas as turmas</option>
        <option v-for="classGroup in lookups.classGroups" :key="classGroup.id" :value="classGroup.id">{{ classGroup.name }}</option>
      </select>
      <select v-model="filters.gender" class="select">
        <option value="">Todos os géneros</option>
        <option value="female">Feminino</option>
        <option value="male">Masculino</option>
      </select>
      <select v-model="filters.location_id" class="select">
        <option value="">Todas as zonas / bairros</option>
        <option v-for="location in lookups.locations" :key="location.id" :value="location.id">{{ location.name }}</option>
      </select>
      <button v-if="hasFilters" class="btn btn-ghost btn-sm" @click="clearFilters">Limpar filtros</button>
      <span class="spacer" />
      <span v-if="meta" class="faint">{{ meta.total }} pessoa(s)</span>
    </div>

    <div v-if="loading && !people.length" class="stack">
      <div v-for="n in 5" :key="n" class="skeleton" style="height: 52px; border-radius: 10px" />
    </div>
    <div v-else-if="!people.length" class="card">
      <EmptyState icon="people" :title="hasFilters ? 'Ninguém corresponde aos filtros' : 'Ainda não há pessoas'"
        :text="hasFilters ? '' : 'As pessoas também são criadas ao registar presenças num culto.'" />
    </div>
    <div v-else class="table-wrap">
      <table class="table">
        <thead>
          <tr><th>Pessoa</th><th>Turma</th><th>Zona / bairro</th><th>Tipo</th><th>Presenças</th><th /></tr>
        </thead>
        <tbody>
          <tr v-for="person in people" :key="person.id" class="clickable" @click="openEdit(person)">
            <td data-label="Pessoa">
              <div>
                <div class="cell-main">{{ person.full_name }}</div>
                <div class="cell-sub">{{ formatPhone(person.phone) }} · {{ person.gender_label }}</div>
                <button
                  v-if="person.relationship"
                  type="button"
                  class="couple"
                  title="Ver dados do relacionamento"
                  @click.stop="viewingRelationshipId = person.relationship.id"
                >
                  <AppIcon name="rings" :size="14" />
                  <span>{{ relationshipPhrase(person.relationship.type, person.gender) }} <strong>{{ person.relationship.partner.full_name }}</strong></span>
                </button>
              </div>
            </td>
            <td data-label="Turma">{{ person.class_group?.name ?? '—' }}</td>
            <td data-label="Zona / bairro">
              <span v-if="person.location">{{ person.location.name }}</span>
              <span v-else class="faint">—</span>
            </td>
            <td data-label="Tipo">
              <span class="badge" :class="`badge-${person.type}`">{{ person.type_label }}</span>
            </td>
            <td data-label="Presenças">
              <div class="attend">
                <strong>{{ person.attendances_count }}</strong>
                <span v-if="person.type === 'visitor'" class="faint">faltam {{ person.attendances_to_membership }}</span>
              </div>
            </td>
            <td data-label="" class="actions"><AppIcon name="chevronRight" class="faint" /></td>
          </tr>
        </tbody>
      </table>
    </div>
    <AppPagination :meta="meta" @change="(p) => { filters.page = p; fetchPeople() }" />

    <AppModal
      :open="modalOpen"
      :title="editing ? editing.full_name : 'Nova pessoa'"
      :subtitle="editing
        ? `${editing.type_label} · ${editing.attendances_count} presença(s)${editing.became_member_at ? ` · membro desde ${formatDate(editing.became_member_at)}` : ''}`
        : 'Escreva o nome: se a pessoa já existir, escolha-a na lista para não a duplicar.'"
      width="620px"
      @close="modalOpen = false"
    >
      <div v-if="switchedFromCreate" class="alert alert-info" style="margin-bottom: 16px">
        Esta pessoa já está registada. Pode actualizar os dados dela abaixo.
      </div>
      <p v-if="editing?.relationship" class="partner">
        <AppIcon name="rings" :size="16" />
        <span>
          {{ relationshipPhrase(editing.relationship.type, editing.gender) }} <strong>{{ editing.relationship.partner.full_name }}</strong>
          <template v-if="editing.relationship.started_at"> desde {{ formatDate(editing.relationship.started_at) }}</template>
        </span>
      </p>
      <form id="person-form" @submit.prevent="save">
        <PersonFields
          :form="form"
          :errors="errors"
          :suggest="!editing"
          show-type
          type-hint="Visitante passa a membro ao 5.º culto. Membro e obreiro mantêm-se."
          @select="onSelectExisting"
        />
      </form>
      <template #footer>
        <button v-if="editing && auth.isAdmin" class="btn btn-danger-ghost" style="margin-right: auto" @click="remove(editing)">
          <AppIcon name="trash" :size="16" /> Eliminar
        </button>
        <button class="btn btn-ghost" @click="modalOpen = false">Cancelar</button>
        <button class="btn btn-primary" form="person-form" :disabled="saving">
          {{ saving ? 'A guardar…' : editing ? 'Guardar' : 'Registar' }}
        </button>
      </template>
    </AppModal>

    <RelationshipDetailsModal :relationship-id="viewingRelationshipId" @close="viewingRelationshipId = null" />
  </div>
</template>

<style scoped>
.couple {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
  padding: 2px 0;
  border: none;
  background: none;
  color: var(--c-text-faint);
  font: inherit;
  font-size: 0.82rem;
  text-align: left;
  cursor: pointer;
}
.couple strong { font-weight: 500; color: var(--c-text-soft); }
.couple:hover strong { color: var(--c-text); text-decoration: underline; text-underline-offset: 3px; }
.couple svg { flex-shrink: 0; }
.partner { display: flex; align-items: center; gap: 8px; margin: 0 0 16px; color: var(--c-text-soft); }
.toolbar + .toolbar { margin-top: -6px; }
.attend { display: flex; flex-direction: column; }
@media (max-width: 640px) { .attend { align-items: flex-end; } }
</style>
