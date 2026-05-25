export default defineNuxtConfig({
    compatibilityDate: '2025-07-15',
    devtools: { enabled: true },

    // Nuxt UI auto-registers @nuxt/icon, @nuxt/fonts and @nuxtjs/color-mode.
    // Do NOT add those separately.
    modules: ['@nuxt/ui'],

    css: ['~/assets/css/main.css'],

    runtimeConfig: {
        public: {
            apiBaseUrl: process.env.NUXT_PUBLIC_API_BASE_URL ?? 'http://localhost:5013',
            googleMapsKey: process.env.NUXT_PUBLIC_GOOGLE_MAPS_KEY ?? '',
        },
    },
})
