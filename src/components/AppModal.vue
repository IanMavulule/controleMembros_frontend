<script>
const openModals = []
</script>

<script setup>
import { onBeforeUnmount, watch } from 'vue'
import AppIcon from './AppIcon.vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  width: { type: String, default: '560px' },
  /** Para diálogos que abrem por cima de outro modal (ex.: confirmações). */
  stacked: { type: Boolean, default: false },
})
const emit = defineEmits(['close'])

/*
 * Pilha de modais abertos, partilhada entre instâncias: só o de cima responde ao Esc
 * e o scroll da página só volta quando todos estiverem fechados.
 */
const id = Symbol('modal')

function onKey(event) {
  if (event.key === 'Escape' && openModals.at(-1) === id) {
    emit('close')
  }
}

function setOpen(isOpen) {
  const index = openModals.indexOf(id)
  if (isOpen && index === -1) {
    openModals.push(id)
    window.addEventListener('keydown', onKey)
  } else if (!isOpen && index !== -1) {
    openModals.splice(index, 1)
    window.removeEventListener('keydown', onKey)
  }
  document.body.style.overflow = openModals.length ? 'hidden' : ''
}

watch(() => props.open, setOpen, { immediate: true })
onBeforeUnmount(() => setOpen(false))
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-backdrop" :class="{ stacked }" @mousedown.self="emit('close')">
        <div class="modal" :style="{ maxWidth: width }" role="dialog" aria-modal="true">
          <header class="modal-header">
            <div>
              <h2 class="modal-title">{{ title }}</h2>
              <p v-if="subtitle" class="modal-subtitle">{{ subtitle }}</p>
            </div>
            <button class="icon-btn" type="button" aria-label="Fechar" @click="emit('close')">
              <AppIcon name="close" />
            </button>
          </header>
          <div class="modal-body">
            <slot />
          </div>
          <footer v-if="$slots.footer" class="modal-footer">
            <slot name="footer" />
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(16, 18, 24, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  z-index: 100;
}
.modal-backdrop.stacked { z-index: 150; }
.modal {
  width: 100%;
  max-height: calc(100vh - 32px);
  background: #fff;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 20px 22px 8px;
}
.modal-title { font-size: 1.15rem; }
.modal-subtitle { margin: 4px 0 0; color: var(--c-text-soft); font-size: 0.9rem; }
.modal-body { padding: 14px 22px 20px; overflow-y: auto; }
.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 14px 22px;
  border-top: 1px solid var(--c-border);
  background: #fcfcfd;
}
.modal-enter-active, .modal-leave-active { transition: opacity 0.18s ease; }
.modal-enter-active .modal, .modal-leave-active .modal { transition: transform 0.18s ease; }
.modal-enter-from, .modal-leave-to { opacity: 0; }
.modal-enter-from .modal, .modal-leave-to .modal { transform: translateY(10px) scale(0.98); }

@media (max-width: 640px) {
  .modal-backdrop { align-items: flex-end; padding: 0; }
  .modal { max-height: 92vh; border-radius: var(--radius-lg) var(--radius-lg) 0 0; }
  .modal-footer > :deep(.btn) { flex: 1; }
}
</style>
