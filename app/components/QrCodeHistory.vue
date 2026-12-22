<script setup lang="ts">
import type { QrCodeHistoryItem } from '#shared/types/qrcode'

const props = defineProps<{
  items: QrCodeHistoryItem[]
  selectedId: string | null
}>()

const emit = defineEmits<{
  select: [item: QrCodeHistoryItem]
  remove: [id: string]
  clear: []
}>()

/** Resumo exibido abaixo do título, com a quantidade de itens salvos. */
const summary = computed(() => props.items.length
  ? `${props.items.length} de ${HISTORY_LIMIT} salvos neste navegador. Clique em um para carregar de novo.`
  : `Os últimos ${HISTORY_LIMIT} QR Codes gerados ficam salvos neste navegador.`)

/** Pede confirmação antes de apagar o histórico inteiro. */
function confirmClear() {
  if (window.confirm('Apagar todo o histórico de QR Codes?')) {
    emit('clear')
  }
}
</script>

<template>
  <div class="history">
    <header class="history__header">
      <div>
        <h2 class="card__title">
          Histórico recente
        </h2>
        <p class="history__summary">
          {{ summary }}
        </p>
      </div>
      <button
        v-if="items.length"
        type="button"
        class="button history__clear"
        @click="confirmClear"
      >
        Limpar histórico
      </button>
    </header>

    <p v-if="!items.length" class="history__empty">
      Nenhum QR Code gerado ainda.
    </p>

    <ul v-else class="history__list">
      <li v-for="item in items" :key="item.id">
        <QrCodeHistoryCard
          :item="item"
          :selected="item.id === selectedId"
          @select="emit('select', item)"
          @remove="emit('remove', item.id)"
        />
      </li>
    </ul>
  </div>
</template>

<style scoped>
.history {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.history__header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem 1rem;
}

.history__clear {
  min-height: 2.25rem;
  padding-block: 0.375rem;
  font-size: 0.875rem;
}

.history__summary {
  margin-top: 0.125rem;
  color: var(--color-text-muted);
  font-size: 0.875rem;
}

.history__empty {
  padding: 1.5rem 1rem;
  border: 2px dashed var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text-muted);
  text-align: center;
}

.history__list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr));
  gap: 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
