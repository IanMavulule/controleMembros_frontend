<script setup>
import { useToast } from '@/composables/useToast'
import AppIcon from './AppIcon.vue'

const toast = useToast()
</script>

<template>
  <Teleport to="body">
    <div class="toasts" aria-live="polite">
      <TransitionGroup name="toast">
        <div v-for="item in toast.items" :key="item.id" class="toast" :class="`toast-${item.type}`">
          <span class="dot" />
          <span class="text">{{ item.message }}</span>
          <button class="icon-btn" aria-label="Fechar" @click="toast.dismiss(item.id)">
            <AppIcon name="close" :size="16" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toasts {
  position: fixed;
  right: 20px;
  bottom: 20px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 200;
  max-width: min(420px, calc(100vw - 32px));
}
.toast {
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--c-black);
  color: #fff;
  padding: 10px 8px 10px 14px;
  border-radius: var(--radius);
  box-shadow: var(--shadow-lg);
  font-size: 0.92rem;
}
.toast .icon-btn { color: #c9ccd1; width: 28px; height: 28px; }
.toast .icon-btn:hover { background: rgba(255, 255, 255, 0.1); color: #fff; }
.text { flex: 1; }
.dot { width: 8px; height: 8px; border-radius: 50%; flex-shrink: 0; background: #4ade80; }
.toast-error .dot { background: #f87171; }
.toast-info .dot { background: var(--c-yellow); }
.toast-enter-active, .toast-leave-active { transition: all 0.2s ease; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(8px); }

@media (max-width: 640px) {
  .toasts { left: 16px; right: 16px; bottom: 16px; max-width: none; }
}
</style>
