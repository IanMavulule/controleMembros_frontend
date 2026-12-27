import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import AppLayout from "@/layouts/AppLayout.vue";

const routes = [
  {
    path: "/login",
    name: "login",
    component: () => import("@/views/LoginView.vue"),
    meta: { guest: true, title: "Entrar" },
  },
  {
    path: "/",
    component: AppLayout,
    meta: { auth: true },
    children: [
      {
        path: "",
        name: "home",
        redirect: () => ({
          name: useAuthStore().isAdmin ? "dashboard" : "worships",
        }),
      },
      {
        path: "dashboard",
        name: "dashboard",
        component: () => import("@/views/DashboardView.vue"),
        meta: { admin: true, title: "Dashboard" },
      },
      {
        path: "dashboard/programas/:id",
        name: "dashboard-program",
        component: () => import("@/views/dashboard/ProgramStatsView.vue"),
        meta: { admin: true, title: "Programa", nav: "dashboard" },
      },
      {
        path: "dashboard/cultos/:id",
        name: "dashboard-worship",
        component: () => import("@/views/dashboard/WorshipStatsView.vue"),
        meta: { admin: true, title: "Estatísticas do culto", nav: "dashboard" },
      },
      {
        path: "cultos",
        name: "worships",
        component: () => import("@/views/WorshipsView.vue"),
        meta: { title: "Cultos" },
      },
      {
        path: "cultos/:id",
        name: "worship",
        component: () => import("@/views/WorshipDetailView.vue"),
        meta: { title: "Culto" },
      },
      {
        path: "pessoas",
        name: "people",
        component: () => import("@/views/PeopleView.vue"),
        meta: { title: "Pessoas" },
      },
      {
        path: "relacionamentos",
        name: "relationships",
        component: () => import("@/views/RelationshipsView.vue"),
        meta: { title: "Relacionamentos" },
      },
      {
        path: "perfil",
        name: "profile",
        component: () => import("@/views/ProfileView.vue"),
        meta: { title: "O meu perfil" },
      },

      {
        path: "programas",
        name: "programs",
        component: () => import("@/views/admin/ProgramsView.vue"),
        meta: { admin: true, title: "Programas" },
      },
      {
        path: "grupos",
        name: "groups",
        component: () => import("@/views/admin/GroupsView.vue"),
        meta: { admin: true, title: "Grupos" },
      },
      {
        path: "utilizadores",
        name: "users",
        component: () => import("@/views/admin/UsersView.vue"),
        meta: { admin: true, title: "Utilizadores" },
      },
      {
        path: "turmas",
        name: "class-groups",
        component: () => import("@/views/admin/ClassGroupsView.vue"),
        meta: { admin: true, title: "Turmas" },
      },
      {
        path: "locais",
        name: "locations",
        component: () => import("@/views/admin/LocationsView.vue"),
        meta: { admin: true, title: "Zonas / bairros" },
      },
    ],
  },
  { path: "/:pathMatch(.*)*", redirect: "/" },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();

  if (auth.isAuthenticated && !auth.loaded) {
    try {
      await auth.fetchMe();
    } catch {
      auth.clearSession();
    }
  }

  if (to.matched.some((route) => route.meta.auth) && !auth.isAuthenticated) {
    return {
      name: "login",
      query: to.fullPath !== "/" ? { redirect: to.fullPath } : {},
    };
  }

  if (to.meta.guest && auth.isAuthenticated) {
    return { name: "home" };
  }

  if (to.meta.admin && !auth.isAdmin) {
    return { name: "worships" };
  }

  return true;
});

router.afterEach((to) => {
  document.title = to.meta.title
    ? `${to.meta.title} · Controle de Membros`
    : "Controle de Membros";
});

export default router;
