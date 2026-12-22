<script setup lang="ts">
import type { QrCodeFormat } from '#shared/types/qrcode'
import type { GeneratedQrCode, QrCodeGeneratorStatus } from '~/composables/useQrCodeGenerator'

const props = defineProps<{
  status: QrCodeGeneratorStatus
  result: GeneratedQrCode | null
  errorMessage: string
}>()

defineEmits<{
  retry: []
  share: []
}>()

const FORMAT_LABELS: Record<QrCodeFormat, string> = {
  png: 'PNG',
  svg: 'SVG',
  jpeg: 'JPEG',
  gif: 'GIF'
}

const MAX_DISPLAY_SIZE = 320

/** Tamanho de exibição: o tamanho real da imagem, limitado para caber no card. */
const displaySize = computed(() => Math.min(props.result?.options.size ?? MAX_DISPLAY_SIZE, MAX_DISPLAY_SIZE))

/** Conteúdo para exibir: Wi-Fi e contato aparecem pela descrição, não pelo texto técnico. */
const contentLabel = computed(() => describeQrCodeContent(props.result?.options.data ?? ''))

/** Texto alternativo da imagem, com o conteúdo resumido quando for muito longo. */
const altText = computed(() => {
  const label = contentLabel.value
  return `QR Code com o conteúdo: ${label.length > 120 ? `${label.slice(0, 120)}...` : label}`
})
</script>

<template>
  <div class="preview" :aria-busy="status === 'loading'">
    <div v-if="status === 'error'" class="preview__state preview__state--error" role="alert">
      <p class="preview__state-title">
        Não foi possível gerar o QR Code
      </p>
      <p class="preview__state-text">
        {{ errorMessage }}
      </p>
      <button type="button" class="button" @click="$emit('retry')">
        Tentar novamente
      </button>
    </div>

    <template v-else-if="result">
      <figure class="preview__figure">
        <div class="preview__frame">
          <img
            :src="result.imageUrl"
            :alt="altText"
            :width="displaySize"
            :height="displaySize"
            class="preview__image"
            :class="{ 'preview__image--stale': status === 'loading' }"
          >
          <span v-if="status === 'loading'" class="preview__overlay">
            <span class="spinner spinner--large" aria-hidden="true" />
          </span>
        </div>
        <figcaption class="preview__caption" :title="contentLabel">
          {{ contentLabel }}
        </figcaption>
      </figure>

      <dl class="preview__details">
        <div>
          <dt>Tamanho</dt>
          <dd>{{ result.options.size }} × {{ result.options.size }} px</dd>
        </div>
        <div>
          <dt>Formato</dt>
          <dd>{{ FORMAT_LABELS[result.options.format] }}</dd>
        </div>
        <div>
          <dt>Correção</dt>
          <dd>{{ result.options.ecc }}</dd>
        </div>
      </dl>

      <div class="preview__actions">
        <a
          :href="result.imageUrl"
          :download="result.fileName"
          class="button button--primary preview__download"
        >
          Baixar {{ FORMAT_LABELS[result.options.format] }}
        </a>
        <button type="button" class="button preview__share" @click="$emit('share')">
          Copiar link
        </button>
      </div>
    </template>

    <div v-else-if="status === 'loading'" class="preview__state">
      <span class="spinner spinner--large" aria-hidden="true" />
      <p class="preview__state-text">
        Gerando QR Code...
      </p>
    </div>

    <div v-else class="preview__state preview__state--empty">
      <svg
        class="preview__empty-icon"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2z"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linejoin="round"
        />
      </svg>
      <p class="preview__state-text">
        O QR Code gerado vai aparecer aqui.
      </p>
    </div>
  </div>
</template>

<style scoped>
.preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.25rem;
  min-height: 22rem;
}

.preview__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  max-width: 22rem;
  text-align: center;
}

.preview__state--empty {
  width: 100%;
  max-width: none;
  padding: 3rem 1rem;
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-lg);
  color: var(--color-text-muted);
}

.preview__state--error {
  padding: 1.5rem;
  border: 1px solid color-mix(in srgb, var(--color-danger) 35%, transparent);
  border-radius: var(--radius-lg);
  background: var(--color-danger-soft);
}

.preview__state-title {
  color: var(--color-danger);
  font-weight: 650;
}

.preview__state-text {
  color: var(--color-text-muted);
}

.preview__empty-icon {
  width: 3rem;
  height: 3rem;
}

.preview__figure {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
}

.preview__frame {
  position: relative;
  padding: 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-checker);
}

.preview__image {
  border-radius: var(--radius-sm);
  transition: opacity 0.2s;
}

.preview__image--stale {
  opacity: 0.35;
}

.preview__overlay {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
}

.preview__caption {
  display: -webkit-box;
  max-width: 100%;
  overflow: hidden;
  color: var(--color-text-muted);
  font-size: 0.875rem;
  text-align: center;
  word-break: break-word;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.preview__details {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
}

.preview__details div {
  display: flex;
  gap: 0.375rem;
  padding: 0.25rem 0.625rem;
  border-radius: 999px;
  background: var(--color-surface-muted);
  font-size: 0.8125rem;
}

.preview__details dt {
  color: var(--color-text-muted);
}

.preview__details dd {
  font-weight: 600;
}

.preview__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem;
  width: 100%;
}

/* Lado a lado no desktop; no celular um embaixo do outro, com a mesma largura */
.preview__actions > .button {
  flex: 1 1 10rem;
  max-width: 16rem;
}
</style>
