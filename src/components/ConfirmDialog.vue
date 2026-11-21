<script setup>
import { useConfirm } from '@/composables/useConfirm'
import AppModal from './AppModal.vue'

const { state, answer } = useConfirm()
</script>

<template>
  <AppModal :open="state.open" :title="state.title" width="420px" stacked @close="answer(false)">
    <p class="muted" style="margin: 0">{{ state.message }}</p>
    <template #footer>
      <button class="btn btn-ghost" @click="answer(false)">Cancelar</button>
      <button class="btn" :class="state.danger ? 'btn-accent' : 'btn-primary'" @click="answer(true)">
        {{ state.confirmText }}
      </button>
    </template>
  </AppModal>
</template>
