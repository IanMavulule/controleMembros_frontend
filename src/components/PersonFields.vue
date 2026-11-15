<script setup>
import { onMounted } from 'vue'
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
})
const emit = defineEmits(['select'])

const { lookups, load } = useLookups()
onMounted(() => load('classGroups'))
</script>

<template>
  <div class="grid-2">
    <FormField label="Primeiro nome" :error="errors.name" required>
      <PersonCombobox
        v-if="suggest && !locked"
        v-model="props.form.name"
        :has-error="Boolean(errors.name)"
        @select="emit('select', $event)"
      />
      <input v-else v-model="props.form.name" class="input" :class="{ 'has-error': errors.name }" :disabled="locked" />
    </FormField>

    <FormField label="Apelido" :error="errors.surname" required>
      <input v-model="props.form.surname" class="input" :class="{ 'has-error': errors.surname }" :disabled="locked" />
    </FormField>

    <FormField label="Celular" :error="errors.phone" hint="Ex.: 84 123 4567" required>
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
      <select v-model="props.form.gender" class="select" :class="{ 'has-error': errors.gender }" :disabled="locked">
        <option value="">Selecione</option>
        <option value="female">Feminino</option>
        <option value="male">Masculino</option>
      </select>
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

    <FormField label="Local (opcional)" :error="errors.location_id" class="span-2">
      <LocationSelect v-model="props.form.location_id" :disabled="locked" :has-error="Boolean(errors.location_id)" />
    </FormField>
  </div>
</template>
