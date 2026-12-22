// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',

  devtools: { enabled: true },

  modules: [
    '@pinia/nuxt',
    '@nuxt/eslint',
    '@nuxtjs/color-mode'
  ],

  css: ['~/assets/css/main.css'],

  // Tema claro/escuro: segue o sistema até o usuário escolher um. A classe vai no <html> (.light ou .dark)
  colorMode: {
    preference: 'system',
    fallback: 'light',
    classSuffix: '',
    storageKey: 'qr-code-studio:theme'
  },

  typescript: {
    strict: true,
    typeCheck: true
  },

  app: {
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      title: 'QR Code Studio',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Gere QR Codes personalizados a partir de textos e URLs e baixe a imagem.' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }
      ]
    }
  },

  // Só no servidor. Dá para sobrescrever com NUXT_GOQR_API_URL e NUXT_GOQR_TIMEOUT (ms)
  runtimeConfig: {
    goqr: {
      apiUrl: 'https://api.qrserver.com/v1/create-qr-code/',
      timeout: 10000
    }
  },

  // Gera o servidor de produção usando a API nativa do Bun (Bun.serve)
  nitro: {
    preset: 'bun'
  }
})
