<script setup>
import { reactive, ref } from 'vue'
import api, { parseError } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import { useToast } from '@/composables/useToast'
import { formatPhone } from '@/utils/format'
import FormField from '@/components/FormField.vue'

const auth = useAuthStore()
const toast = useToast()

const profile = reactive({
  name: auth.user?.name ?? '',
  lastname: auth.user?.lastname ?? '',
  email: auth.user?.email ?? '',
  phone: auth.user?.phone ?? '',
})
const profileErrors = ref({})
const savingProfile = ref(false)

const password = reactive({ current_password: '', password: '', password_confirmation: '' })
const passwordErrors = ref({})
const savingPassword = ref(false)

async function saveProfile() {
  savingProfile.value = true
  profileErrors.value = {}
  const payload = auth.isAdmin ? { ...profile } : { phone: profile.phone }
  try {
    const { data } = await api.put('/auth/me', payload)
    auth.user = data.data
    toast.success(data.message)
  } catch (error) {
    const parsed = parseError(error)
    profileErrors.value = parsed.fieldErrors
    toast.error(parsed.message)
  } finally {
    savingProfile.value = false
  }
}

async function changePassword() {
  savingPassword.value = true
  passwordErrors.value = {}
  try {
    const { data } = await api.patch('/auth/password', password)
    Object.assign(password, { current_password: '', password: '', password_confirmation: '' })
    toast.success(data.message)
  } catch (error) {
    const parsed = parseError(error)
    passwordErrors.value = parsed.fieldErrors
    toast.error(parsed.message)
  } finally {
    savingPassword.value = false
  }
}
</script>

<template>
  <div class="page">
    <div class="page-header">
      <div>
        <h1 class="page-title">O meu perfil</h1>
        <p class="page-subtitle">
          {{ auth.user?.user_code }} · {{ auth.user?.role_label }} · {{ formatPhone(auth.user?.phone) }}
        </p>
      </div>
    </div>

    <div class="profile-grid">
      <form class="card stack" @submit.prevent="saveProfile">
        <h2 class="card-title">Dados pessoais</h2>
        <div class="grid-2">
          <FormField label="Nome" :error="profileErrors.name">
            <input v-model="profile.name" class="input" :disabled="!auth.isAdmin" />
          </FormField>
          <FormField label="Apelido" :error="profileErrors.lastname">
            <input v-model="profile.lastname" class="input" :disabled="!auth.isAdmin" />
          </FormField>
          <FormField label="Email" :error="profileErrors.email" class="span-2">
            <input v-model="profile.email" type="email" class="input" :disabled="!auth.isAdmin" />
          </FormField>
          <FormField
            label="Celular (usado no login)"
            :error="profileErrors.phone"
            class="span-2"
            :hint="auth.isAdmin ? '' : 'Só o administrador pode alterar nome e email.'"
          >
            <input v-model="profile.phone" class="input" inputmode="tel" />
          </FormField>
        </div>
        <div class="row">
          <span class="spacer" />
          <button class="btn btn-primary" :disabled="savingProfile">Guardar</button>
        </div>
      </form>

      <form class="card stack" @submit.prevent="changePassword">
        <h2 class="card-title">Alterar palavra-passe</h2>
        <FormField label="Palavra-passe actual" :error="passwordErrors.current_password">
          <input v-model="password.current_password" type="password" class="input" autocomplete="current-password" />
        </FormField>
        <FormField
          label="Nova palavra-passe"
          :error="passwordErrors.password"
          hint="Mínimo 8 caracteres, com maiúsculas, minúsculas e números."
        >
          <input v-model="password.password" type="password" class="input" autocomplete="new-password" />
        </FormField>
        <FormField label="Confirmar nova palavra-passe">
          <input v-model="password.password_confirmation" type="password" class="input" autocomplete="new-password" />
        </FormField>
        <div class="row">
          <span class="spacer" />
          <button class="btn btn-primary" :disabled="savingPassword">Alterar</button>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.profile-grid { display: grid; grid-template-columns: 1.3fr 1fr; gap: 18px; align-items: start; }
.card-title { margin: 0; }
@media (max-width: 900px) { .profile-grid { grid-template-columns: 1fr; } }
</style>
