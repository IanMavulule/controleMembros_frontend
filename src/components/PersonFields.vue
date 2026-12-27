<script setup>
import { onMounted, useId } from 'vue'
import { useLookups } from '@/composables/useLookups'
import FormField from './FormField.vue'
import PersonCombobox from './PersonCombobox.vue'
import LocationSelect from './LocationSelect.vue'

/**
 * Campos de uma pessoa. O nome sugere pessoas já registadas; quando uma é escolhida
 * ("locked"), os campos ficam preenchidos com os dados dela e bloqueados.
 */
const props = defineProps({
  form: { type: Object, required: true },
  errors: { type: Object, default: () => ({}) },
  locked: { type: Boolean, default: false },
  suggest: { type: Boolean, default: true },
  /** Mostra o campo Tipo (visitante/membro/obreiro) logo a seguir ao género. */
  showType: { type: Boolean, default: false },
  typeHint: { type: String, default: '' },
})
const emit = defineEmits(['select'])

const { lookups, load } = useLookups()
onMounted(() => load('classGroups'))

const genderGroup = useId()
const genders = [
  { value: 'female', label: 'Feminino' },
  { value: 'male', label: 'Masculino' },
]
const types = [
  { value: 'visitor', label: 'Visitante' },
  { value: 'member', label: 'Membro' },
  { value: 'obreiro', label: 'Obreiro' },
]
</script>

<template>
  <div class="grid-2">
    <FormField label="Nome completo" :error="errors.name" class="span-2" required>
      <PersonCombobox
        v-if="suggest && !locked"
        v-model="props.form.name"
        placeholder="Ex.: Maria Cossa"
        :has-error="Boolean(errors.name)"
        @select="emit('select', $event)"
      />
      <input
        v-else
        v-model="props.form.name"
        class="input"
        :class="{ 'has-error': errors.name }"
        placeholder="Ex.: Maria Cossa"
        :disabled="locked"
      />
    </FormField>

    <FormField
      label="Celular (opcional)"
      :error="errors.phone"
      hint="Sem número, a pessoa não é reconhecida noutros cultos."
    >
      <input
        v-model="props.form.phone"
        class="input"
        :class="{ 'has-error': errors.phone }"
        inputmode="tel"
        placeholder="+258 8X XXX XXXX"
        :disabled="locked"
      />
    </FormField>

    <FormField label="Género" :error="errors.gender" required>
      <div class="radio-group" :class="{ 'has-error': errors.gender }" role="radiogroup" aria-label="Género">
        <label
          v-for="gender in genders"
          :key="gender.value"
          class="radio-option"
          :class="{ checked: props.form.gender === gender.value, disabled: locked }"
        >
          <input v-model="props.form.gender" type="radio" :name="genderGroup" :value="gender.value" :disabled="locked" />
          <span class="radio-dot" />
          {{ gender.label }}
        </label>
      </div>
    </FormField>

    <FormField v-if="showType" label="Tipo" :error="errors.type" :hint="typeHint">
      <div class="tabs type-tabs">
        <button
          v-for="type in types"
          :key="type.value"
          type="button"
          :class="{ active: props.form.type === type.value }"
          @click="props.form.type = type.value"
        >
          {{ type.label }}
        </button>
      </div>
    </FormField>

    <FormField label="Turma (opcional)" :error="errors.class_group_id">
      <select
        v-model="props.form.class_group_id"
        class="select"
        :class="{ 'has-error': errors.class_group_id }"
        :disabled="locked"
      >
        <option :value="null">Sem turma</option>
        <option v-for="classGroup in lookups.classGroups" :key="classGroup.id" :value="classGroup.id">
          {{ classGroup.name }}
        </option>
      </select>
    </FormField>

    <FormField label="Zona / bairro (opcional)" :error="errors.location_id" class="span-2">
      <LocationSelect v-model="props.form.location_id" :disabled="locked" :has-error="Boolean(errors.location_id)" />
    </FormField>
  </div>
</template>

<style scoped>
.type-tabs { display: flex; width: 100%; }
.type-tabs button { flex: 1; }
.radio-group { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.radio-option {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 0 14px;
  border: 1px solid transparent;
  border-radius: var(--radius);
  background: var(--c-field);
  font-weight: 500;
  color: var(--c-text);
  cursor: pointer;
  transition: border-color 0.15s, background 0.15s;
}
.radio-option input { position: absolute; opacity: 0; pointer-events: none; }
.radio-dot {
  flex: none;
  width: 18px;
  height: 18px;
  border: 2px solid var(--c-text-faint);
  border-radius: 50%;
  background: #fff;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.radio-option.checked { border-color: var(--c-red); background: #fff; }
.radio-option.checked .radio-dot { border-color: var(--c-red); box-shadow: inset 0 0 0 3px #fff; background: var(--c-red); }
.radio-option:focus-within { border-color: var(--c-red); }
.radio-option.disabled { cursor: default; opacity: 0.7; }
.radio-group.has-error .radio-option:not(.checked) { border-color: var(--c-red); background: #fff; }
</style>
