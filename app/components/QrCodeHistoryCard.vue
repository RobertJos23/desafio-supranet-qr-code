<script setup lang="ts">
import type { QrCodeHistoryItem } from '#shared/types/qrcode'

const props = defineProps<{
  item: QrCodeHistoryItem
  selected: boolean
}>()

defineEmits<{
  select: []
  remove: []
}>()

const THUMBNAIL_SIZE = 120
const dateFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

const thumbnailFailed = ref(false)

/** Miniatura pedida ao proxy em tamanho pequeno, com as mesmas cores e formato do original. */
const thumbnailUrl = computed(() => buildQrCodeApiPath({ ...props.item.options, size: THUMBNAIL_SIZE }))

/** Conteúdo para exibir: Wi-Fi e contato aparecem pela descrição, não pelo texto técnico. */
const contentLabel = computed(() => describeQrCodeContent(props.item.options.data))

/** Data de criação formatada, ex.: 22/12/2026, 14:35 */
const createdAtLabel = computed(() => dateFormatter.format(new Date(props.item.createdAt)))
</script>

<template>
  <article class="history-card" :class="{ 'history-card--selected': selected }">
    <button
      type="button"
      class="history-card__main"
      :aria-current="selected ? 'true' : undefined"
      :title="`Carregar: ${contentLabel}`"
      @click="$emit('select')"
    >
      <span class="history-card__thumb">
        <img
          v-if="!thumbnailFailed"
          :src="thumbnailUrl"
          alt=""
          width="56"
          height="56"
          loading="lazy"
          decoding="async"
          @error="thumbnailFailed = true"
        >
        <span v-else class="history-card__thumb-fallback" aria-hidden="true">QR</span>
      </span>
      <span class="history-card__info">
        <span class="history-card__data">{{ contentLabel }}</span>
        <span class="history-card__meta">
          {{ item.options.size }} px · {{ item.options.format.toUpperCase() }}
        </span>
        <time class="history-card__date" :datetime="item.createdAt">{{ createdAtLabel }}</time>
      </span>
    </button>

    <button
      type="button"
      class="history-card__remove"
      aria-label="Remover do histórico"
      title="Remover do histórico"
      @click="$emit('remove')"
    >
      &times;
    </button>
  </article>
</template>

<style scoped>
.history-card {
  position: relative;
  display: flex;
  height: 100%;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  transition: border-color 0.15s, box-shadow 0.15s;
}

.history-card:hover {
  border-color: var(--color-border-strong);
}

.history-card--selected {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 1px var(--color-primary);
}

.history-card__main {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 0.75rem;
  min-width: 0;
  padding: 0.625rem 2.25rem 0.625rem 0.625rem;
  border: 0;
  border-radius: inherit;
  background: none;
  text-align: left;
  cursor: pointer;
}

.history-card__thumb {
  display: grid;
  flex-shrink: 0;
  place-items: center;
  width: 3.5rem;
  height: 3.5rem;
  overflow: hidden;
  border-radius: var(--radius-sm);
  background: var(--color-checker);
}

.history-card__thumb-fallback {
  color: var(--color-text-muted);
  font-size: 0.75rem;
  font-weight: 700;
}

.history-card__info {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.history-card__data {
  overflow: hidden;
  font-size: 0.9rem;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.history-card__meta,
.history-card__date {
  color: var(--color-text-muted);
  font-size: 0.8rem;
}

.history-card__remove {
  position: absolute;
  top: 0.375rem;
  right: 0.375rem;
  display: grid;
  place-items: center;
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-muted);
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
}

.history-card__remove:hover {
  background: var(--color-danger-soft);
  color: var(--color-danger);
}
</style>
