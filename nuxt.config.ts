// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: [
    '@nuxt/ui',
  ],

  devtools: {
    enabled: true,
  },

  css: ['~/assets/css/main.css'],

  // Dark only: the class is static so a stored or system light preference cannot switch the theme.
  app: {
    head: {
      htmlAttrs: {
        class: 'dark',
      },
    },
  },

  ui: {
    colorMode: false,
  },

  compatibilityDate: '2026-06-30',

  nitro: {
    preset: 'cloudflare_module',
    cloudflare: {
      nodeCompat: true,
      deployConfig: false,
    },
  },
});
