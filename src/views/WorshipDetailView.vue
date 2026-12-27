<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api, { cleanParams, parseError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import { formatDate, formatDateTime, formatPhone, initials, nowTime } from '@/utils/format'
import { emptyPersonForm, personToForm } from '@/utils/person'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import AppPagination from '@/components/AppPagination.vue'
import EmptyState from '@/components/EmptyState.vue'
import ExportButton from '@/components/ExportButton.vue'
import RefreshButton from '@/components/RefreshButton.vue'
import FormField from '@/components/FormField.vue'
import PersonFields from '@/components/PersonFields.vue'
import RelationshipField from '@/components/RelationshipField.vue'
import { waitForPendingSaves } from '@/composables/usePendingSaves'
import WorshipForm from '@/components/WorshipForm.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const toast = useToast()
const { confirm } = useConfirm()

const worship = ref(null)
const notFound = ref(false)

async function fetchWorship() {
  try {
    const { data } = await api.get(`/worships/${route.params.id}`)
    worship.value = data.data
  } catch (error) {
    const parsed = parseError(error)
    // Ao actualizar, uma falha de rede não deve esconder a página nem o formulário a meio.
    if (!worship.value || [403, 404].includes(parsed.status)) notFound.value = true
    if (parsed.status !== 404) toast.error(parsed.message)
  }
}

/* ------------------------------ Presenças ------------------------------ */
const attendanceFilters = reactive({ search: '', type: '', page: 1 })
const attendees = ref([])
const meta = ref(null)
const summary = ref({ total: 0, visitors: 0, members: 0 })
const loadingAttendees = ref(true)

async function fetchAttendees() {
  loadingAttendees.value = true
  try {
    const { data } = await api.get(`/worships/${route.params.id}/attendances`, {
      params: cleanParams({ ...attendanceFilters, per_page: 25 }),
    })
    attendees.value = data.data
    meta.value = data.meta
    summary.value = data.summary
  } catch (error) {
    toast.error(parseError(error).message)
  } finally {
    loadingAttendees.value = false
  }
}

/** Volta a pedir os dados do culto, mantendo os filtros, a página e o formulário. */
function refresh() {
  return Promise.all([fetchWorship(), fetchAttendees()])
}

let searchTimer
watch(
  () => [attendanceFilters.search, attendanceFilters.type],
  () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(() => {
      attendanceFilters.page = 1
      fetchAttendees()
    }, 300)
  },
)

async function removeAttendee(person) {
  const ok = await confirm({
    title: 'Remover presença',
    message: `Remover ${person.full_name} deste culto? A pessoa continua registada no sistema.`,
    confirmText: 'Remover',
    danger: true,
  })
  if (!ok) return
  try {
    const { data } = await api.delete(`/worships/${route.params.id}/attendances/${person.id}`)
    toast.success(data.message)
    fetchAttendees()
  } catch (error) {
    toast.error(parseError(error).message)
  }
}

/* ------------------------- Registar presença -------------------------- */
const personForm = reactive({ ...emptyPersonForm(), type: 'visitor' })
const selectedPerson = ref(null)
const relationship = ref(null)
const registerErrors = ref({})
const registering = ref(false)
const phoneMatch = ref(null)

// Escolher uma pessoa já registada preenche o formulário com os dados dela; os campos ficam
// editáveis e, ao confirmar, a presença é registada e os dados dela actualizados.
function selectPerson(person) {
  selectedPerson.value = person
  relationship.value = null
  Object.assign(personForm, { ...personToForm(person), type: person.type })
  registerErrors.value = {}
  phoneMatch.value = null
}

function resetRegister() {
  selectedPerson.value = null
  relationship.value = null
  phoneMatch.value = null
  registerErrors.value = {}
  Object.assign(personForm, { ...emptyPersonForm(), type: 'visitor' })
}

// Se o número escrito já pertence a alguém, propõe usar essa pessoa.
let phoneTimer
watch(
  () => personForm.phone,
  (phone) => {
    clearTimeout(phoneTimer)
    phoneMatch.value = null
    if (selectedPerson.value || String(phone).replace(/\D/g, '').length < 9) return
    phoneTimer = setTimeout(async () => {
      try {
        const { data } = await api.get('/people/lookup', { params: { phone } })
        if (!selectedPerson.value) phoneMatch.value = data.data
      } catch {
        phoneMatch.value = null
      }
    }, 350)
  },
)

const alreadyPresent = computed(
  () => selectedPerson.value && attendees.value.some((person) => person.id === selectedPerson.value.id),
)

async function register() {
  registering.value = true
  registerErrors.value = {}
  await waitForPendingSaves()
  const payload = { ...personForm }
  if (selectedPerson.value) payload.person_id = selectedPerson.value.id
  if (relationship.value) {
    payload.partner_id = relationship.value.person.id
    payload.relationship_type = relationship.value.type
    payload.relationship_started_at = relationship.value.started_at || null
  }
  try {
    const { data } = await api.post(`/worships/${route.params.id}/attendances`, payload)
    if (data.promoted_to_member) toast.info(`🎉 ${data.message}`)
    else toast.success(data.message)
    resetRegister()
    fetchAttendees()
  } catch (error) {
    const parsed = parseError(error)
    registerErrors.value = parsed.fieldErrors
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  } finally {
    registering.value = false
  }
}

/* ------------------------- Editar / finalizar ------------------------- */
const editOpen = ref(false)
const editForm = reactive({})
const editErrors = ref({})
const savingEdit = ref(false)

function openEdit() {
  const { program_id, name, title, date, start_time } = worship.value
  Object.assign(editForm, { program_id, name, title: title ?? '', date, start_time })
  editErrors.value = {}
  editOpen.value = true
}

async function saveEdit() {
  savingEdit.value = true
  editErrors.value = {}
  try {
    const { data } = await api.put(`/worships/${route.params.id}`, editForm)
    worship.value = data.data
    toast.success(data.message)
    editOpen.value = false
  } catch (error) {
    const parsed = parseError(error)
    editErrors.value = parsed.fieldErrors
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  } finally {
    savingEdit.value = false
  }
}

const finishOpen = ref(false)
const endTime = ref('')
const finishError = ref('')
const finishing = ref(false)

const isFinished = computed(() => Boolean(worship.value?.end_time))

function openFinish() {
  endTime.value = nowTime()
  finishError.value = ''
  finishOpen.value = true
}

async function finish() {
  if (endTime.value && endTime.value <= worship.value.start_time) {
    finishError.value = 'A hora de fim deve ser posterior à hora de início.'
    return
  }

  // Finalizar é definitivo: o culto fica fechado a presenças e alterações.
  const ok = await confirm({
    title: 'Finalizar o culto?',
    message: `O culto termina às ${endTime.value}. Depois de finalizado não pode ser reaberto: não será possível registar ou remover presenças, nem editar o culto.`,
    confirmText: 'Sim, finalizar',
    danger: true,
  })
  if (!ok) return

  finishing.value = true
  finishError.value = ''
  try {
    const { data } = await api.patch(`/worships/${route.params.id}/finish`, { end_time: endTime.value })
    worship.value = data.data
    toast.success(data.message)
    finishOpen.value = false
  } catch (error) {
    const parsed = parseError(error)
    finishError.value = parsed.fieldErrors.end_time || parsed.message
  } finally {
    finishing.value = false
  }
}

async function removeWorship() {
  const ok = await confirm({
    title: 'Eliminar culto',
    message: 'O culto e todas as presenças registadas nele serão eliminados. Esta acção não pode ser desfeita.',
    confirmText: 'Eliminar culto',
    danger: true,
  })
  if (!ok) return
  try {
    const { data } = await api.delete(`/worships/${route.params.id}`)
    toast.success(data.message)
    router.push({ name: 'worships' })
  } catch (error) {
    toast.error(parseError(error).message)
  }
}

onMounted(() => {
  fetchWorship()
  fetchAttendees()
})
</script>

<template>
  <div class="page">
    <RouterLink :to="{ name: 'worships' }" class="back"><AppIcon name="chevronLeft" :size="16" /> Cultos</RouterLink>

    <div v-if="notFound" class="card">
      <EmptyState icon="church" title="Culto não encontrado" text="Pode não existir ou não ter acesso a ele." />
    </div>

    <template v-else-if="worship">
      <div class="page-header">
        <div>
          <div class="row" style="gap: 8px; margin-bottom: 6px">
            <span class="chip"><AppIcon name="layers" :size="13" /> {{ worship.program?.name }}</span>
            <span class="badge" :class="worship.end_time ? 'badge-done' : 'badge-open'">
              {{ worship.end_time ? 'Finalizado' : 'Em curso' }}
            </span>
          </div>
          <h1 class="page-title">{{ worship.name }}</h1>
          <p class="page-subtitle">
            {{ formatDate(worship.date, true) }} · {{ worship.start_time }}{{ worship.end_time ? ` – ${worship.end_time}` : '' }}
            <template v-if="worship.title"> · “{{ worship.title }}”</template>
          </p>
        </div>
        <div class="row">
          <RefreshButton :action="refresh" />
          <ExportButton
            :url="`/exports/worships/${worship.id}/attendances`"
            :params="{ search: attendanceFilters.search, type: attendanceFilters.type }"
            label="Exportar presentes"
          />
          <!-- As estatísticas (dashboard) são só do admin. -->
          <RouterLink
            v-if="auth.isAdmin"
            :to="{ name: 'dashboard-worship', params: { id: worship.id } }"
            class="btn btn-ghost"
          >
            <AppIcon name="dashboard" :size="16" /> Estatísticas
          </RouterLink>
          <template v-if="!isFinished">
            <button class="btn btn-ghost" @click="openEdit"><AppIcon name="edit" :size="16" /> Editar</button>
            <button class="btn btn-primary" @click="openFinish">
              <AppIcon name="flag" :size="16" /> Finalizar culto
            </button>
          </template>
          <button v-if="auth.isAdmin" class="icon-btn" title="Eliminar culto" @click="removeWorship">
            <AppIcon name="trash" />
          </button>
        </div>
      </div>

      <div class="summary">
        <div class="summary-item"><strong>{{ summary.total }}</strong><span>Presentes</span></div>
        <div class="summary-item members"><strong>{{ summary.members }}</strong><span>Membros</span></div>
        <div class="summary-item visitors"><strong>{{ summary.visitors }}</strong><span>Visitantes</span></div>
      </div>

      <div class="layout">
        <!-- Culto finalizado: fechado a presenças -->
        <section v-if="isFinished" class="card register locked">
          <span class="lock-icon"><AppIcon name="lock" :size="20" /></span>
          <h2 class="card-title">Culto finalizado</h2>
          <p class="muted" style="margin: 0">
            Terminou às {{ worship.end_time }}. Já não é possível registar ou remover presenças nem editar o culto.
          </p>
          <p class="faint" style="margin: 12px 0 0">Pode consultar e exportar a lista de presentes.</p>
        </section>

        <!-- Registar presença -->
        <section v-else class="card register">
          <h2 class="card-title">Registar presença</h2>
          <p class="muted hint-text">
            Escreva o nome: se a pessoa já estiver registada, escolha-a na lista e corrija os dados se for preciso.
            Caso contrário, preencha os dados.
          </p>

          <div v-if="selectedPerson" class="selected">
            <span class="avatar">{{ initials(selectedPerson.name) }}</span>
            <div class="selected-main">
              <strong>{{ selectedPerson.full_name }}</strong>
              <span>
                {{ selectedPerson.type_label }} · {{ selectedPerson.attendances_count ?? 0 }} presença(s)
                <template v-if="selectedPerson.type === 'visitor'">
                  · faltam {{ selectedPerson.attendances_to_membership }} para membro
                </template>
              </span>
            </div>
            <button class="btn btn-ghost btn-sm" @click="resetRegister">Trocar</button>
          </div>

          <div v-if="alreadyPresent" class="alert alert-warning" style="margin-bottom: 14px">
            {{ selectedPerson.full_name }} já está registado(a) neste culto.
          </div>

          <div v-if="phoneMatch" class="alert alert-info phone-match">
            <span>Este número pertence a <strong>{{ phoneMatch.full_name }}</strong>.</span>
            <button class="btn btn-sm btn-primary" @click="selectPerson(phoneMatch)">Usar esta pessoa</button>
          </div>

          <form @submit.prevent="register">
            <PersonFields
              :form="personForm"
              :errors="registerErrors"
              :suggest="!selectedPerson"
              show-type
              type-hint="Visitante passa a membro ao 5.º culto. Quem for registado como membro ou obreiro mantém-se."
              @select="selectPerson"
            />
            <RelationshipField
              v-model="relationship"
              style="margin-top: 16px"
              :gender="personForm.gender"
              :relationship="selectedPerson?.relationship"
              :errors="registerErrors"
            />
            <button class="btn btn-accent btn-block" style="margin-top: 18px" :disabled="registering || alreadyPresent">
              <AppIcon name="check" :size="16" />
              {{ registering ? 'A registar…' : selectedPerson ? 'Confirmar presença e guardar dados' : 'Registar e confirmar presença' }}
            </button>
          </form>
        </section>

        <!-- Lista de presenças -->
        <section class="attendees">
          <div class="toolbar">
            <div class="search-input" style="flex: 1">
              <AppIcon name="search" :size="16" />
              <input v-model="attendanceFilters.search" class="input" placeholder="Procurar presente…" />
            </div>
            <div class="tabs">
              <button :class="{ active: !attendanceFilters.type }" @click="attendanceFilters.type = ''">Todos</button>
              <button :class="{ active: attendanceFilters.type === 'member' }" @click="attendanceFilters.type = 'member'">Membros</button>
              <button :class="{ active: attendanceFilters.type === 'visitor' }" @click="attendanceFilters.type = 'visitor'">Visitantes</button>
              <button :class="{ active: attendanceFilters.type === 'obreiro' }" @click="attendanceFilters.type = 'obreiro'">Obreiros</button>
            </div>
          </div>

          <div v-if="loadingAttendees" class="stack">
            <div v-for="n in 3" :key="n" class="skeleton" style="height: 52px; border-radius: 10px" />
          </div>
          <div v-else-if="!attendees.length" class="card">
            <EmptyState icon="people" title="Ainda sem presenças" text="As pessoas registadas aparecem aqui." />
          </div>
          <div v-else class="table-wrap">
            <table class="table">
              <thead>
                <tr><th>Pessoa</th><th>Turma</th><th>Tipo</th><th>Registo</th><th /></tr>
              </thead>
              <tbody>
                <tr v-for="person in attendees" :key="person.id">
                  <td data-label="Pessoa">
                    <div>
                      <div class="cell-main">{{ person.full_name }}</div>
                      <div class="cell-sub">{{ formatPhone(person.phone) }}</div>
                    </div>
                  </td>
                  <td data-label="Turma">{{ person.class_group?.name ?? '—' }}</td>
                  <td data-label="Tipo">
                    <span class="badge" :class="`badge-${person.type}`">{{ person.type_label }}</span>
                  </td>
                  <td data-label="Registo" class="faint">{{ formatDateTime(person.registered_at) }}</td>
                  <td data-label="" class="actions">
                    <button v-if="!isFinished" class="icon-btn" title="Remover presença" @click="removeAttendee(person)">
                      <AppIcon name="trash" :size="16" />
                      </button>
                    
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <AppPagination :meta="meta" @change="(page) => { attendanceFilters.page = page; fetchAttendees() }" />
        </section>
      </div>
    </template>

    <div v-else class="stack">
      <div class="skeleton" style="height: 28px; width: 40%" />
      <div class="skeleton" style="height: 120px" />
    </div>

    <AppModal :open="editOpen" title="Editar culto" @close="editOpen = false">
      <form id="edit-worship" @submit.prevent="saveEdit">
        <WorshipForm :form="editForm" :errors="editErrors" />
      </form>
      <template #footer>
        <button class="btn btn-ghost" @click="editOpen = false">Cancelar</button>
        <button class="btn btn-primary" form="edit-worship" :disabled="savingEdit">Guardar</button>
      </template>
    </AppModal>

    <AppModal
      :open="finishOpen"
      title="Finalizar culto"
      :subtitle="`Começou às ${worship?.start_time}.`"
      width="420px"
      @close="finishOpen = false"
    >
      <form id="finish-worship" class="stack" @submit.prevent="finish">
        <FormField label="Hora de fim" :error="finishError" required>
          <input v-model="endTime" type="time" class="input" :class="{ 'has-error': finishError }" required />
        </FormField>
        <p class="alert alert-warning" style="margin: 0">
          Esta acção é definitiva: depois de finalizado, o culto não pode ser reaberto.
        </p>
      </form>
      <template #footer>
        <button class="btn btn-ghost" @click="finishOpen = false">Cancelar</button>
        <button class="btn btn-primary" form="finish-worship" :disabled="finishing">Finalizar</button>
      </template>
    </AppModal>
  </div>
</template>

<style scoped>
.back {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 14px;
  color: var(--c-text-soft);
  text-decoration: none;
  font-size: 0.9rem;
  font-weight: 500;
}
.back:hover { color: var(--c-text); }

.summary {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 18px;
}
.summary-item {
  border: 1px solid var(--c-border);
  border-radius: var(--radius-lg);
  padding: 14px 18px;
  display: flex;
  align-items: baseline;
  gap: 10px;
}
.summary-item strong { font-size: 1.7rem; line-height: 1; }
.summary-item span { color: var(--c-text-soft); font-size: 0.9rem; }
.summary-item.members strong { color: var(--c-green); }
.summary-item.visitors strong { color: #a07f00; }

.layout { display: grid; grid-template-columns: 420px minmax(0, 1fr); gap: 20px; align-items: start; }
.register { position: sticky; top: 20px; }
.card-title { margin-bottom: 4px; }
.hint-text { font-size: 0.86rem; margin: 0 0 16px; }

.locked { background: #fafbfc; }
.lock-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: var(--c-muted-bg);
  color: var(--c-text-soft);
  margin-bottom: 12px;
}

.selected {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  margin-bottom: 14px;
  border-radius: var(--radius);
  background: var(--c-green-soft);
}
.selected .avatar {
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--c-green);
  color: #fff;
  display: grid;
  place-items: center;
  font-weight: 600;
  font-size: 0.85rem;
  flex-shrink: 0;
}
.selected-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.selected-main span { font-size: 0.8rem; color: var(--c-text-soft); }

.phone-match {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

/* No cartão de registo, os campos ficam numa coluna. */
.register :deep(.grid-2) { grid-template-columns: 1fr; }
.register :deep(.span-2) { grid-column: auto; }

@media (max-width: 1100px) {
  .layout { grid-template-columns: 1fr; }
  .register { position: static; }
  .register :deep(.grid-2) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .register :deep(.span-2) { grid-column: span 2; }
}
@media (max-width: 640px) {
  .summary-item { flex-direction: column; gap: 2px; padding: 12px; }
  .summary-item strong { font-size: 1.4rem; }
  .register :deep(.grid-2) { grid-template-columns: 1fr; }
  .register :deep(.span-2) { grid-column: auto; }
}
</style>
