<script setup lang="ts">
import type { QrCodeHistoryItem, QrCodeOptions, QrCodePreferences } from '#shared/types/qrcode'
import { DEFAULT_QR_CODE_OPTIONS } from '#shared/utils/qrcode'

const route = useRoute()
const router = useRouter()
const history = useQrHistoryStore()
const preferences = useQrPreferencesStore()
const toast = useToast()
const { status, result, errorMessage, isLoading, generate } = useQrCodeGenerator()

// Página aberta por um link compartilhado (/?data=...): o formulário já nasce preenchido, inclusive no SSR
const sharedQrCode = parseSharedQrCode(route.query)

const formOptions = ref<QrCodeOptions>({ ...(sharedQrCode?.valid ? sharedQrCode.options : DEFAULT_QR_CODE_OPTIONS) })
const selectedHistoryId = ref<string | null>(null)
const previewSection = ref<HTMLElement | null>(null)

// Guarda a última ação para o botão "Tentar novamente" refazer exatamente ela
let lastAttempt: (() => Promise<void>) | null = null

onMounted(() => {
  if (!sharedQrCode) {
    // Sem link, o formulário começa com as configurações que a pessoa salvou como padrão
    if (preferences.saved) formOptions.value = { ...formOptions.value, ...preferences.saved }
    return
  }

  if (sharedQrCode.valid) handleOpenShared(sharedQrCode.options)
  else toast.show('O link aberto tem configurações inválidas, então o QR Code não foi gerado.', 'error')

  // Tira a query da barra de endereço para um F5 depois de mexer no formulário não voltar ao link
  router.replace({ query: {} })
})

/** Gera o QR Code com as opções do formulário e salva no histórico quando der certo. */
async function handleGenerate(options: QrCodeOptions) {
  lastAttempt = () => handleGenerate(options)
  selectedHistoryId.value = null
  scrollToPreview()

  if (!(await generate(options))) return

  const item = history.add(options)
  selectedHistoryId.value = item.id
  toast.show('QR Code gerado e salvo no histórico.', 'success')
}

/** Carrega um item do histórico no formulário e mostra a imagem dele em destaque. */
async function handleSelectHistory(item: QrCodeHistoryItem) {
  lastAttempt = () => handleSelectHistory(item)
  formOptions.value = { ...item.options }
  selectedHistoryId.value = item.id
  scrollToPreview()

  if (await generate(item.options)) {
    toast.show('QR Code carregado do histórico.', 'info')
  }
}

/** Mostra o QR Code de um link compartilhado. Não entra no histórico, que guarda só o que a pessoa gerou. */
async function handleOpenShared(options: QrCodeOptions) {
  lastAttempt = () => handleOpenShared(options)
  scrollToPreview()

  if (await generate(options)) {
    toast.show('QR Code aberto pelo link compartilhado.', 'info')
  }
}

/** Copia um link que abre o app com o QR Code exibido no preview. */
async function handleShare() {
  if (!result.value) return

  const url = buildShareUrl(window.location.href, result.value.options)
  if (await copyToClipboard(url)) {
    toast.show('Link copiado. Quem abrir vai ver este mesmo QR Code.', 'success')
  }
  else {
    toast.show('Não foi possível copiar o link neste navegador.', 'error')
  }
}

/** Salva as configurações do formulário como padrão para as próximas visitas. */
function handleSaveDefaults(settings: QrCodePreferences) {
  if (preferences.save(settings)) {
    toast.show('Configurações salvas. O formulário vai abrir assim da próxima vez.', 'success')
  }
  else {
    toast.show('Não foi possível salvar as configurações neste navegador.', 'error')
  }
}

/** Volta o padrão e o formulário para as configurações de fábrica. O conteúdo digitado continua. */
function handleResetDefaults() {
  preferences.reset()
  formOptions.value = { ...formOptions.value, ...FACTORY_PREFERENCES }
  toast.show('O formulário voltou às configurações originais.', 'info')
}

/** Remove um item do histórico. */
function handleRemoveHistory(id: string) {
  history.remove(id)
  if (selectedHistoryId.value === id) selectedHistoryId.value = null
  toast.show('QR Code removido do histórico.')
}

/** Apaga o histórico inteiro. */
function handleClearHistory() {
  history.clear()
  selectedHistoryId.value = null
  toast.show('Histórico apagado.')
}

/** Refaz a última ação que falhou (gerar ou carregar do histórico). */
function handleRetry() {
  lastAttempt?.()
}

/** Em telas pequenas o preview fica abaixo do formulário; rola até ele para o usuário ver o resultado. */
function scrollToPreview() {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  previewSection.value?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' })
}
</script>

<template>
  <div class="studio">
    <section class="studio__intro">
      <h1 class="studio__title">
        Gerador de QR Code
      </h1>
      <p class="studio__subtitle">
        Digite um texto ou URL, escolha tamanho, cores e formato e baixe a imagem.
      </p>
    </section>

    <div class="studio__workspace">
      <section class="card studio__panel" aria-labelledby="form-title">
        <h2 id="form-title" class="card__title">
          Conteúdo e configurações
        </h2>
        <QrCodeForm
          v-model="formOptions"
          :loading="isLoading"
          :has-custom-defaults="preferences.saved !== null"
          @submit="handleGenerate"
          @save-defaults="handleSaveDefaults"
          @reset-defaults="handleResetDefaults"
        />
      </section>

      <section
        ref="previewSection"
        class="card studio__panel"
        aria-labelledby="preview-title"
      >
        <h2 id="preview-title" class="card__title">
          Pré-visualização
        </h2>
        <QrCodePreview
          :status="status"
          :result="result"
          :error-message="errorMessage"
          @retry="handleRetry"
          @share="handleShare"
        />
      </section>
    </div>

    <section class="card" aria-label="Histórico recente">
      <!-- O histórico vem do localStorage: só existe no navegador e é carregado sob demanda -->
      <ClientOnly>
        <LazyQrCodeHistory
          :items="history.items"
          :selected-id="selectedHistoryId"
          @select="handleSelectHistory"
          @remove="handleRemoveHistory"
          @clear="handleClearHistory"
        />
        <template #fallback>
          <div class="studio__history-loading">
            <h2 class="card__title">
              Histórico recente
            </h2>
            <p>Carregando histórico...</p>
          </div>
        </template>
      </ClientOnly>
    </section>
  </div>
</template>

<style scoped>
.studio {
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
}

.studio__title {
  font-size: clamp(1.5rem, 4vw, 2rem);
  font-weight: 750;
  letter-spacing: -0.02em;
}

.studio__subtitle {
  margin-top: 0.25rem;
  color: var(--color-text-muted);
}

.studio__workspace {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 1.5rem;
  align-items: start;
}

.studio__panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  scroll-margin-top: 1rem;
}

.studio__history-loading p {
  margin-top: 0.25rem;
  color: var(--color-text-muted);
  font-size: 0.875rem;
}

@media (max-width: 860px) {
  .studio__workspace {
    grid-template-columns: 1fr;
  }
}
</style>
