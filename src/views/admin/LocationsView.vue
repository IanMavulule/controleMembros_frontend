<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import api, { parseError } from '@/services/api'
import { useLookups } from '@/composables/useLookups'
import { useToast } from '@/composables/useToast'
import { useConfirm } from '@/composables/useConfirm'
import AppIcon from '@/components/AppIcon.vue'
import AppModal from '@/components/AppModal.vue'
import EmptyState from '@/components/EmptyState.vue'
import FormField from '@/components/FormField.vue'
import SimpleCrud from '@/components/SimpleCrud.vue'

const tab = ref('locations')
const toast = useToast()
const { confirm } = useConfirm()
const { lookups, load, refresh } = useLookups()

const provinceFilter = ref('')
const search = ref('')
const loading = ref(true)

onMounted(async () => {
  await load('provinces', 'locations')
  loading.value = false
})

const filtered = computed(() =>
  lookups.locations.filter((location) => {
    if (provinceFilter.value && String(location.province_id) !== String(provinceFilter.value)) return false
    if (!search.value) return true
    return location.name.toLowerCase().includes(search.value.toLowerCase())
  }),
)

const modalOpen = ref(false)
const editing = ref(null)
const form = reactive({ province_id: '', name: '' })
const errors = ref({})
const saving = ref(false)

function openCreate() {
  editing.value = null
  Object.assign(form, { province_id: provinceFilter.value || '', name: '' })
  errors.value = {}
  modalOpen.value = true
}

function openEdit(location) {
  editing.value = location
  Object.assign(form, { province_id: location.province_id, name: location.name })
  errors.value = {}
  modalOpen.value = true
}

async function save() {
  saving.value = true
  errors.value = {}
  try {
    const { data } = editing.value
      ? await api.put(`/locations/${editing.value.id}`, form)
      : await api.post('/locations', form)
    toast.success(data.message)
    modalOpen.value = false
    await refresh('locations')
  } catch (error) {
    const parsed = parseError(error)
    errors.value = parsed.fieldErrors
    if (!Object.keys(parsed.fieldErrors).length) toast.error(parsed.message)
  } finally {
    saving.value = false
  }
}

async function remove(location) {
  const ok = await confirm({ title: 'Eliminar local', message: `Eliminar "${location.name}"?`, confirmText: 'Eliminar', danger: true })
  if (!ok) return
  try {
    const { data } = await api.delete(`/locations/${location.id}`)
    toast.success(data.message)
    await refresh('locations')
  } catch (error) {
    toast.error(parseError(error).message)
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">Províncias e locais</h1>
        <p class="page-subtitle">Os locais (bairros) pertencem a uma província e identificam onde a pessoa vive.</p>
      </div>
      <div class="tabs">
        <button :class="{ active: tab === 'locations' }" @click="tab = 'locations'">Locais</button>
        <button :class="{ active: tab === 'provinces' }" @click="tab = 'provinces'">Províncias</button>
      </div>
    </div>

    <SimpleCrud
      v-if="tab === 'provinces'"
      endpoint="/provinces"
      singular="província"
      icon="map"
      placeholder="Ex.: Maputo Cidade"
      @changed="refresh('provinces')"
    />

    <template v-else>
      <div class="toolbar">
        <div class="search-input" style="flex: 1">
          <AppIcon name="search" :size="16" />
          <input v-model="search" class="input" placeholder="Procurar local…" />
        </div>
        <select v-model="provinceFilter" class="select">
          <option value="">Todas as províncias</option>
          <option v-for="province in lookups.provinces" :key="province.id" :value="province.id">{{ province.name }}</option>
        </select>
        <button class="btn btn-primary" @click="openCreate"><AppIcon name="plus" :size="16" /> Adicionar local</button>
      </div>

      <div v-if="loading" class="skeleton" style="height: 120px" />
      <div v-else-if="!filtered.length" class="card">
        <EmptyState icon="map" title="Sem locais" text="Adicione os bairros onde vivem as pessoas da igreja." />
      </div>
      <div v-else class="table-wrap">
        <table class="table">
          <thead><tr><th>Local</th><th>Província</th><th /></tr></thead>
          <tbody>
            <tr v-for="location in filtered" :key="location.id">
              <td data-label="Local" class="cell-main">{{ location.name }}</td>
              <td data-label="Província">{{ location.province?.name }}</td>
              <td data-label="" class="actions">
                <button class="icon-btn" title="Editar" @click="openEdit(location)"><AppIcon name="edit" :size="16" /></button>
                <button class="icon-btn" title="Eliminar" @click="remove(location)"><AppIcon name="trash" :size="16" /></button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <AppModal :open="modalOpen" :title="editing ? 'Editar local' : 'Novo local'" width="460px" @close="modalOpen = false">
      <form id="location-form" class="stack" @submit.prevent="save">
        <FormField label="Província" :error="errors.province_id" required>
          <select v-model="form.province_id" class="select" :class="{ 'has-error': errors.province_id }">
            <option value="">Selecione</option>
            <option v-for="province in lookups.provinces" :key="province.id" :value="province.id">{{ province.name }}</option>
          </select>
        </FormField>
        <FormField label="Nome do local" :error="errors.name" hint="Único dentro da província." required>
          <input v-model="form.name" class="input" :class="{ 'has-error': errors.name }" placeholder="Ex.: Matola Rio" />
        </FormField>
      </form>
      <template #footer>
        <button class="btn btn-ghost" @click="modalOpen = false">Cancelar</button>
        <button class="btn btn-primary" form="location-form" :disabled="saving">Guardar</button>
      </template>
    </AppModal>
  </div>
</template>
