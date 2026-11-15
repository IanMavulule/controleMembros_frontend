import { defineStore } from 'pinia'
import api, { tokenStorage } from '@/services/api'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: null,
    token: tokenStorage.get(),
    loaded: false,
  }),

  getters: {
    isAuthenticated: (state) => Boolean(state.token),
    isAdmin: (state) => state.user?.role === 'admin',
    initials: (state) => {
      if (!state.user) return ''
      return `${state.user.name?.[0] ?? ''}${state.user.lastname?.[0] ?? ''}`.toUpperCase()
    },
  },

  actions: {
    async login(phone, password) {
      const { data } = await api.post('/auth/login', { phone, password })
      this.token = data.data.token
      this.user = data.data.user
      this.loaded = true
      tokenStorage.set(this.token)
    },

    async fetchMe() {
      if (!this.token) return
      try {
        const { data } = await api.get('/auth/me')
        this.user = data.data
      } finally {
        this.loaded = true
      }
    },

    async logout() {
      try {
        if (this.token) await api.post('/auth/logout')
      } catch {
        /* a sessão pode já ter expirado */
      }
      this.clearSession()
    },

    clearSession() {
      this.token = null
      this.user = null
      this.loaded = false
      tokenStorage.clear()
    },
  },
})
