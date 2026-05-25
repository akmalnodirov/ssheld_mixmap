<script setup>
import { ref } from 'vue';

// Sidebar starts collapsed (only a thin edge tab visible), like Google Maps.
const sidebarOpen = ref(false);

function toggleSidebar() {
  sidebarOpen.value = !sidebarOpen.value;
}
function closeSidebar() {
  sidebarOpen.value = false;
}

// ── Nav items ────────────────────────────────────────────────────────────
// TODO: adjust labels / paths to match your actual routes.
// (Guessed from the pages visible in the project: company, search,
//  speed-camera, vin-verification.)
const navItems = [
  { label: 'Home',             to: '/',                 icon: 'home' },
  { label: 'Company',          to: '/company',          icon: 'building' },
  { label: 'Search',           to: '/search',           icon: 'search' },
  { label: 'Speed Cameras',    to: '/speed-camera',     icon: 'camera' },
  { label: 'VIN Verification', to: '/vin-verification', icon: 'badge' },
];
</script>

<template>
  <div class="flex flex-col h-screen bg-slate-50 dark:bg-slate-900 antialiased
              [font-family:-apple-system,BlinkMacSystemFont,'SF_Pro_Text','Segoe_UI',sans-serif]">

    <!-- ── Header ──────────────────────────────────────────────────────────── -->
    <header
        class="relative z-30 flex items-center gap-3 px-4 h-14 shrink-0
             bg-white/70 dark:bg-slate-800/70 backdrop-blur-xl
             border-b border-slate-200/70 dark:border-slate-700/70
             shadow-sm"
    >
      <!-- Hamburger -->
      <button
          @click="toggleSidebar"
          :aria-expanded="sidebarOpen"
          aria-label="Toggle menu"
          class="w-9 h-9 flex items-center justify-center rounded-xl
               text-slate-600 dark:text-slate-300
               hover:bg-slate-100 dark:hover:bg-slate-700/60 active:scale-95 transition"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
        </svg>
      </button>

      <!-- Brand -->
      <div class="flex items-center gap-2">
        <div class="w-7 h-7 rounded-lg bg-[#002b4d] dark:bg-blue-600 flex items-center justify-center text-white text-xs font-bold">M</div>
        <span class="text-[15px] font-semibold tracking-tight text-slate-800 dark:text-slate-100">mixmap</span>
      </div>

      <div class="flex-1"></div>
      <!-- (header actions slot — add buttons/avatar here later if needed) -->
    </header>

    <!-- ── Body: sidebar + page ────────────────────────────────────────────── -->
    <div class="relative flex-1 min-h-0">

      <!-- Backdrop (only when open) -->
      <Transition name="fade">
        <div
            v-if="sidebarOpen"
            @click="closeSidebar"
            class="absolute inset-0 z-20 bg-black/20 dark:bg-black/40 backdrop-blur-[1px]"
        ></div>
      </Transition>

      <!-- Sidebar -->
      <aside
          class="absolute top-0 left-0 z-30 h-full
               bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl
               border-r border-slate-200/70 dark:border-slate-700/70
               shadow-[0_8px_40px_rgba(0,0,0,0.12)]
               transition-transform duration-300 ease-out
               w-64 max-w-[80vw]"
          :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
      >
        <nav class="flex flex-col gap-1 p-3 pt-4">
          <p class="px-3 pb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Menu</p>

          <NuxtLink
              v-for="item in navItems"
              :key="item.to"
              :to="item.to"
              @click="closeSidebar"
              class="group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium
                   text-slate-600 dark:text-slate-300
                   hover:bg-slate-100 dark:hover:bg-slate-700/60 transition"
              active-class="!bg-blue-50 dark:!bg-blue-900/30 !text-blue-600 dark:!text-blue-400"
          >
            <span class="w-5 h-5 shrink-0 flex items-center justify-center">
              <!-- Home -->
              <svg v-if="item.icon === 'home'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
              <!-- Building -->
              <svg v-else-if="item.icon === 'building'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0H5m14 0h2m-2 0h-2M5 21H3m2 0h2M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5"/></svg>
              <!-- Search -->
              <svg v-else-if="item.icon === 'search'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
              <!-- Camera (speed camera) -->
              <svg v-else-if="item.icon === 'camera'" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
              <!-- Badge (VIN) -->
              <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            </span>
            {{ item.label }}
          </NuxtLink>
        </nav>
      </aside>

      <!-- Thin edge tab (visible only when sidebar is closed) — Google-Maps-style reopen -->
      <Transition name="fade">
        <button
            v-if="!sidebarOpen"
            @click="toggleSidebar"
            aria-label="Open menu"
            class="absolute top-1/2 -translate-y-1/2 left-0 z-20
                 w-6 h-16 flex items-center justify-center
                 bg-white/85 dark:bg-slate-800/85 backdrop-blur-md
                 border border-l-0 border-slate-200/70 dark:border-slate-700/70
                 rounded-r-xl shadow-md
                 text-slate-400 dark:text-slate-500
                 hover:text-blue-500 hover:w-7 transition-all"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M9 5l7 7-7 7"/>
          </svg>
        </button>
      </Transition>

      <!-- Page content -->
      <main class="h-full w-full overflow-auto">
        <slot />
      </main>
    </div>
  </div>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
