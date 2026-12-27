<script setup>
import { ref } from 'vue'
import { formatPhone, initials } from '@/utils/format'
import AppIcon from './AppIcon.vue'
import PersonCombobox from './PersonCombobox.vue'
import QuickPersonModal from './QuickPersonModal.vue'

/**
 * Escolhe uma pessoa já registada. O valor é a pessoa completa ou null:
 * texto escrito sem escolher ninguém da lista não conta como escolha. Quem ainda não existir
 * pode ser registado na hora, com o género pedido em params.gender.
 */
defineProps({
  modelValue: { type: Object, default: null },
  params: { type: Object, default: () => ({}) },
  hasError: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue'])

const term = ref('')
const creating = ref(false)

function choose(person) {
  term.value = ''
  creating.value = false
  emit('update:modelValue', person)
}
</script>

<template>
  <div v-if="modelValue" class="picked" :class="{ 'has-error': hasError }">
    <span class="avatar">{{ initials(modelValue.name) }}</span>
    <span class="picked-main">
      <strong>{{ modelValue.full_name }}</strong>
      <span>{{ formatPhone(modelValue.phone) }} · {{ modelValue.type_label }}</span>
    </span>
    <button type="button" class="icon-btn" title="Trocar pessoa" aria-label="Trocar pessoa" @click="choose(null)">
      <AppIcon name="close" :size="16" />
    </button>
  </div>
  <PersonCombobox
    v-else
    v-model="term"
    :params="params"
    :has-error="hasError"
    title="Escolha uma pessoa"
    empty-text="Ninguém encontrado entre as pessoas sem relacionamento."
    placeholder="Procurar por nome ou número…"
    @select="choose"
  >
    <template v-if="params.gender" #footer>
      <button type="button" class="create" @click="creating = true">
        <AppIcon name="userPlus" :size="16" />
        <span>Registar <strong>{{ term.trim() }}</strong> como nova pessoa</span>
      </button>
    </template>
  </PersonCombobox>
  <QuickPersonModal
    v-if="params.gender"
    :open="creating"
    :gender="params.gender"
    :initial-text="term"
    @close="creating = false"
    @created="choose"
  />
</template>

<style scoped>
.create {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 4px;
  padding: 10px 8px;
  border: none;
  border-top: 1px solid var(--c-border);
  background: transparent;
  color: var(--c-text-soft);
  font: inherit;
  font-size: 0.88rem;
  text-align: left;
  cursor: pointer;
}
.create:hover { color: var(--c-text); background: var(--c-muted-bg); }
.create strong { color: var(--c-text); }
.create svg { flex-shrink: 0; }
.picked {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border: 1px solid var(--c-border);
  border-radius: var(--radius);
}
.picked.has-error { border-color: var(--c-red); }
.avatar {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--c-field);
  display: grid;
  place-items: center;
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--c-text-soft);
}
.picked-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.picked-main strong { font-size: 0.9rem; }
.picked-main span { font-size: 0.78rem; color: var(--c-text-faint); }
</style>
