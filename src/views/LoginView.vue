<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { parseError } from '@/services/api'
import FormField from '@/components/FormField.vue'
import logo from '@/assets/logo.webp'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const form = reactive({ phone: '', password: '' })
const errors = ref({})
const message = ref(route.query.expired ? 'A sua sessão expirou. Entre novamente.' : '')
const loading = ref(false)
const showPassword = ref(false)

async function submit() {
  loading.value = true
  errors.value = {}
  message.value = ''
  try {
    await auth.login(form.phone, form.password)
    router.replace(route.query.redirect || { name: 'home' })
  } catch (error) {
    const parsed = parseError(error)
    errors.value = parsed.fieldErrors
    message.value = Object.keys(parsed.fieldErrors).length ? '' : parsed.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <div class="login-card">
      <div class="banner">
        <img :src="logo" alt="Igreja Ministério Tabernáculo de Oração — Raíz de Davi" />
      </div>
      <div class="flag-stripe"><span /><span /><span /></div>

      <div class="login-body">
        <h1>Controle de Membros</h1>
        <p class="muted">Entre com o seu número de celular para gerir cultos e presenças.</p>

        <form class="stack" @submit.prevent="submit">
          <div v-if="message" class="alert" :class="{ 'alert-warning': route.query.expired }">{{ message }}</div>

          <FormField label="Número de celular" :error="errors.phone">
            <input
              v-model="form.phone"
              class="input"
              :class="{ 'has-error': errors.phone }"
              inputmode="tel"
              autocomplete="username"
              placeholder="+258 84 123 4567"
              required
              autofocus
            />
          </FormField>

          <FormField label="Palavra-passe" :error="errors.password">
            <div class="password">
              <input
                v-model="form.password"
                class="input"
                :class="{ 'has-error': errors.password }"
                :type="showPassword ? 'text' : 'password'"
                autocomplete="current-password"
                required
              />
              <button type="button" class="toggle" @click="showPassword = !showPassword">
                {{ showPassword ? 'Ocultar' : 'Mostrar' }}
              </button>
            </div>
          </FormField>

          <button class="btn btn-primary btn-block" :disabled="loading">
            {{ loading ? 'A entrar…' : 'Entrar' }}
          </button>
        </form>
      </div>
    </div>
    <p class="faint footer">Igreja Ministério Tabernáculo de Oração · Raíz de Davi</p>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  background: #fff;
}
.login-card {
  width: 100%;
  max-width: 420px;
}
.banner {
  background: var(--c-muted-bg);
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  padding: 32px;
  display: grid;
  place-items: center;
}
.banner img { width: 132px; height: 132px; }
.flag-stripe { height: 7px; }
.login-body { padding: 26px 0 0; }
h1 { font-size: 1.6rem; letter-spacing: -0.01em; }
.login-body > .muted { margin: 6px 0 22px; }
.password { position: relative; }
.password .input { padding-right: 84px; }
.toggle {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  color: var(--c-text-soft);
  cursor: pointer;
  padding: 6px 8px;
}
.footer { margin-top: 28px; text-align: center; }
</style>
