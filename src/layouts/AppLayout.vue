<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import AppIcon from '@/components/AppIcon.vue'
import logo from '@/assets/logo.webp'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const drawerOpen = ref(false)

const sections = computed(() => {
  const main = [
    ...(auth.isAdmin ? [{ to: 'dashboard', label: 'Dashboard', icon: 'dashboard' }] : []),
    { to: 'worships', label: 'Cultos', icon: 'church' },
    { to: 'people', label: 'Pessoas', icon: 'people' },
    { to: 'relationships', label: 'Relacionamentos', icon: 'rings' },
  ]

  if (!auth.isAdmin) return [{ title: null, items: main }]

  return [
    { title: null, items: main },
    {
      title: 'Administração',
      items: [
        { to: 'programs', label: 'Programas', icon: 'layers' },
        { to: 'groups', label: 'Grupos', icon: 'group' },
        { to: 'users', label: 'Utilizadores', icon: 'shield' },
        { to: 'class-groups', label: 'Turmas', icon: 'book' },
        { to: 'locations', label: 'Zonas / bairros', icon: 'map' },
      ],
    },
  ]
})

watch(() => route.fullPath, () => (drawerOpen.value = false))

async function logout() {
  await auth.logout()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="shell">
    <aside class="sidebar" :class="{ open: drawerOpen }">
      <div class="brand">
        <img :src="logo" alt="Igreja Ministério Tabernáculo de Oração — Raíz de Davi" />
        <div>
          <strong>Raíz de Davi</strong>
          <span>Controle de membros</span>
        </div>
      </div>
      <div class="flag-stripe brand-stripe"><span /><span /><span /></div>

      <nav class="nav">
        <div v-for="(section, index) in sections" :key="index" class="nav-section">
          <p v-if="section.title" class="nav-title">{{ section.title }}</p>
          <RouterLink v-for="item in section.items" :key="item.to" :to="{ name: item.to }" class="nav-link">
            <AppIcon :name="item.icon" />
            <span>{{ item.label }}</span>
          </RouterLink>
        </div>
      </nav>

      <div class="sidebar-footer">
        <RouterLink :to="{ name: 'profile' }" class="me">
          <span class="avatar">{{ auth.initials }}</span>
          <span class="me-text">
            <strong>{{ auth.user?.name }} {{ auth.user?.lastname }}</strong>
            <span>{{ auth.user?.role_label }}</span>
          </span>
        </RouterLink>
        <button class="icon-btn" title="Terminar sessão" aria-label="Terminar sessão" @click="logout">
          <AppIcon name="logout" />
        </button>
      </div>
    </aside>

    <div v-if="drawerOpen" class="scrim" @click="drawerOpen = false" />

    <div class="content">
      <header class="topbar">
        <button class="icon-btn" aria-label="Abrir menu" @click="drawerOpen = true">
          <AppIcon name="menu" :size="22" />
        </button>
        <img :src="logo" alt="" class="topbar-logo" />
        <strong>{{ route.meta.title }}</strong>
      </header>
      <main>
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped>
.shell { min-height: 100vh; }

.sidebar {
  position: fixed;
  inset: 0 auto 0 0;
  width: var(--sidebar-w);
  background: #fff;
  border-right: 1px solid var(--c-border);
  display: flex;
  flex-direction: column;
  z-index: 50;
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 18px 14px;
}
.brand img { width: 46px; height: 46px; border-radius: 50%; }
.brand strong { display: block; font-size: 0.98rem; }
.brand span { font-size: 0.78rem; color: var(--c-text-faint); }
.brand-stripe { margin: 0 18px; border-radius: 999px; height: 4px; }

.nav { flex: 1; overflow-y: auto; padding: 16px 12px; }
.nav-section + .nav-section { margin-top: 18px; }
.nav-title {
  margin: 0 0 6px;
  padding: 0 10px;
  font-size: 0.72rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--c-text-faint);
}
.nav-link {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 10px;
  border-radius: var(--radius-sm);
  color: var(--c-text-soft);
  text-decoration: none;
  font-weight: 500;
  font-size: 0.93rem;
  position: relative;
}
.nav-link:hover { background: var(--c-muted-bg); color: var(--c-text); }
.nav-link.router-link-active { background: var(--c-muted-bg); color: var(--c-text); font-weight: 600; }
.nav-link.router-link-active::before {
  content: '';
  position: absolute;
  left: -12px;
  top: 8px;
  bottom: 8px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--c-red);
}

.sidebar-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px;
  border-top: 1px solid var(--c-border);
}
.me {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  padding: 6px;
  border-radius: var(--radius-sm);
}
.me:hover { background: var(--c-muted-bg); }
.avatar {
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  border-radius: 50%;
  background: var(--c-black);
  color: #fff;
  display: grid;
  place-items: center;
  font-size: 0.8rem;
  font-weight: 600;
}
.me-text { min-width: 0; display: flex; flex-direction: column; }
.me-text strong { font-size: 0.86rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.me-text span { font-size: 0.76rem; color: var(--c-text-faint); }

.content { margin-left: var(--sidebar-w); min-height: 100vh; }
.topbar { display: none; }
.scrim { display: none; }

@media (max-width: 960px) {
  .sidebar {
    transform: translateX(-100%);
    transition: transform 0.22s ease;
    box-shadow: var(--shadow-lg);
  }
  .sidebar.open { transform: none; }
  .scrim {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(16, 18, 24, 0.35);
    z-index: 40;
  }
  .content { margin-left: 0; }
  .topbar {
    position: sticky;
    top: 0;
    z-index: 30;
    display: flex;
    align-items: center;
    gap: 10px;
    height: var(--topbar-h);
    padding: 0 12px;
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(8px);
    border-bottom: 1px solid var(--c-border);
  }
  .topbar-logo { width: 30px; height: 30px; border-radius: 50%; }
}
</style>
