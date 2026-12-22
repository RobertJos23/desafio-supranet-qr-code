// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',

  devtools: { enabled: true },

  modules: [
    '@pinia/nuxt',
    '@nuxt/eslint'
  ],

  typescript: {
    strict: true,
    typeCheck: true
  },

  app: {
    head: {
      title: 'QR Code Studio',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: 'Generate and customize QR codes with ease' }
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
