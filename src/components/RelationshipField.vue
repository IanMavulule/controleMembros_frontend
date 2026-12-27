<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { formatDate, todayIso } from '@/utils/format'
import { relationshipPhrase, relationshipType, relationshipTypes } from '@/utils/relationship'
import AppIcon from './AppIcon.vue'
import AppModal from './AppModal.vue'
import FormField from './FormField.vue'
import PersonPicker from './PersonPicker.vue'

/**
 * Relacionamento no registo de uma pessoa. Escolher um tipo abre um modal para indicar com
 * quem, do género oposto. O valor é { type, person, started_at } ou null.
 */
const props = defineProps({
  modelValue: { type: Object, default: null },
  gender: { type: String, default: '' },
  /** Relacionamento já registado da pessoa: mostra-se apenas, não se altera aqui. */
  relationship: { type: Object, default: null },
  errors: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['update:modelValue'])

const partnerLabel = computed(() => (props.gender === 'female' ? 'Homem' : 'Mulher'))
const searchParams = computed(() => ({
  gender: props.gender === 'female' ? 'male' : 'female',
  without_relationship: 1,
}))
const error = computed(
  () => props.errors.partner_id || props.errors.relationship_type || props.errors.relationship_started_at || '',
)

const open = ref(false)
const draft = reactive({ type: 'wedding', person: null, started_at: '' })
const draftError = ref('')

function openPicker(type) {
  const current = props.modelValue
  Object.assign(draft, {
    type,
    person: current?.person ?? null,
    // A data pertence ao tipo: a do noivado não serve para o casamento.
    started_at: current?.type === type ? current.started_at : '',
  })
  draftError.value = ''
  open.value = true
}

function confirmPartner() {
  if (!draft.person) {
    draftError.value = 'Escolha uma pessoa da lista.'
    return
  }
  emit('update:modelValue', { ...draft })
  open.value = false
}

// O par é sempre do género oposto: mudar o género invalida a escolha.
watch(
  () => props.gender,
  () => props.modelValue && emit('update:modelValue', null),
)
</script>

<template>
  <FormField
    label="Relacionamento"
    :error="error"
    :hint="!relationship && !gender ? 'Escolha primeiro o género para indicar o relacionamento.' : ''"
  >
    <p v-if="relationship" class="couple">
      <AppIcon name="rings" :size="16" />
      <span>
        {{ relationshipPhrase(relationship.type, gender) }} <strong>{{ relationship.partner.full_name }}</strong>
      </span>
    </p>
    <template v-else>
      <div class="tabs type-tabs">
        <button type="button" :class="{ active: !modelValue }" @click="emit('update:modelValue', null)">Nenhum</button>
        <button
          v-for="type in relationshipTypes"
          :key="type.value"
          type="button"
          :class="{ active: modelValue?.type === type.value }"
          :disabled="!gender"
          @click="openPicker(type.value)"
        >
          {{ type.status[gender] ?? type.label }}
        </button>
      </div>
      <p v-if="modelValue" class="couple chosen">
        <AppIcon name="rings" :size="16" />
        <span>
          {{ relationshipPhrase(modelValue.type, gender) }} <strong>{{ modelValue.person.full_name }}</strong>
          <template v-if="modelValue.started_at"> desde {{ formatDate(modelValue.started_at) }}</template>
        </span>
        <button type="button" class="btn btn-ghost btn-sm" @click="openPicker(modelValue.type)">Alterar</button>
      </p>
    </template>

    <AppModal
      :open="open"
      :title="`${relationshipPhrase(draft.type, gender)}…`"
      subtitle="Procure a pessoa; se ainda não existir, pode registá-la aqui."
      width="480px"
      @close="open = false"
    >
      <form id="partner-form" class="partner-form" @submit.prevent="confirmPartner">
        <FormField :label="partnerLabel" :error="draft.person ? '' : draftError" required>
          <PersonPicker v-model="draft.person" :params="searchParams" :has-error="Boolean(draftError && !draft.person)" />
        </FormField>
        <FormField :label="`${relationshipType(draft.type).dateLabel} (opcional)`">
          <input v-model="draft.started_at" type="date" class="input" :max="todayIso()" />
        </FormField>
      </form>
      <template #footer>
        <button type="button" class="btn btn-ghost" @click="open = false">Cancelar</button>
        <button class="btn btn-primary" form="partner-form">Confirmar</button>
      </template>
    </AppModal>
  </FormField>
</template>

<style scoped>
.type-tabs { display: flex; width: 100%; }
.type-tabs button { flex: 1 1 auto; }
.type-tabs button:disabled { opacity: 0.5; cursor: not-allowed; }
.couple { display: flex; align-items: center; gap: 8px; margin: 0; color: var(--c-text-soft); font-size: 0.9rem; }
.couple svg { flex-shrink: 0; }
.couple strong { color: var(--c-text); font-weight: 600; }
.chosen { margin-top: 8px; }
.chosen .btn { margin-left: auto; }
/* Altura mínima para a lista de sugestões caber dentro do modal. */
.partner-form { display: grid; gap: 16px; align-content: start; min-height: 360px; }
@media (max-width: 640px) { .type-tabs button { padding-inline: 8px; } }
</style>
