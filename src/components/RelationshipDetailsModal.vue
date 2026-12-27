<script setup>
import { computed, ref, watch } from 'vue'
import api, { parseError } from '@/services/api'
import { useToast } from '@/composables/useToast'
import { formatDate, formatDateTime, formatPhone, initials } from '@/utils/format'
import { relationshipType } from '@/utils/relationship'
import AppModal from './AppModal.vue'

/** Dados de um relacionamento, só para consulta. Abre quando recebe um id. */
const props = defineProps({
  relationshipId: { type: Number, default: null },
})
const emit = defineEmits(['close'])

const toast = useToast()
const relationship = ref(null)

const partners = computed(() =>
  relationship.value
    ? [
        { label: 'Homem', person: relationship.value.man },
        { label: 'Mulher', person: relationship.value.woman },
      ]
    : [],
)

watch(
  () => props.relationshipId,
  async (id) => {
    if (!id) return
    relationship.value = null
    try {
      const { data } = await api.get(`/relationships/${id}`)
      if (id === props.relationshipId) relationship.value = data.data
    } catch (error) {
      if (id !== props.relationshipId) return
      toast.error(parseError(error).message)
      emit('close')
    }
  },
)
</script>

<template>
  <AppModal :open="Boolean(relationshipId)" title="Dados do relacionamento" width="480px" @close="emit('close')">
    <div v-if="!relationship" class="skeleton" style="height: 220px; border-radius: 10px" />
    <div v-else class="details">
      <div v-for="{ label, person } in partners" :key="label" class="partner">
        <span class="avatar">{{ initials(person.name) }}</span>
        <div class="partner-main">
          <span class="cell-sub">{{ label }}</span>
          <strong>{{ person.full_name }}</strong>
          <span class="cell-sub">{{ formatPhone(person.phone) }}</span>
        </div>
        <span class="badge" :class="`badge-${person.type}`">{{ person.type_label }}</span>
      </div>
      <dl>
        <div><dt>Tipo</dt><dd>{{ relationship.type_label }}</dd></div>
        <div><dt>{{ relationshipType(relationship.type).dateLabel }}</dt><dd>{{ formatDate(relationship.started_at) }}</dd></div>
        <div><dt>Há quanto tempo</dt><dd>{{ relationship.duration ?? '—' }}</dd></div>
        <div><dt>Registado por</dt><dd>{{ relationship.created_by?.name ?? '—' }}</dd></div>
        <div><dt>Registado em</dt><dd>{{ formatDateTime(relationship.created_at) }}</dd></div>
      </dl>
    </div>
    <template #footer>
      <button class="btn btn-ghost" @click="emit('close')">Fechar</button>
    </template>
  </AppModal>
</template>

<style scoped>
.details { display: grid; gap: 10px; }
.partner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
}
.avatar {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--c-field);
  display: grid;
  place-items: center;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--c-text-soft);
}
.partner-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
dl { margin: 6px 0 0; }
dl > div { display: flex; justify-content: space-between; gap: 16px; padding: 10px 2px; }
dl > div + div { border-top: 1px solid var(--c-border); }
dt { color: var(--c-text-soft); }
dd { margin: 0; font-weight: 600; text-align: right; }
</style>
