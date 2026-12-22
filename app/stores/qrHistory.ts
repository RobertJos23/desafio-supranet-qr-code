import type { QrCodeHistoryItem, QrCodeOptions } from '#shared/types/qrcode'

const STORAGE_KEY = 'qr-code-studio:history'

/** Histórico dos últimos QR Codes gerados, salvo no localStorage do navegador. */
export const useQrHistoryStore = defineStore('qrHistory', () => {
  const items = ref<QrCodeHistoryItem[]>([])
  /** Vira true depois que o histórico salvo foi lido do navegador. */
  const restored = ref(false)

  /** Carrega o histórico salvo no navegador. No servidor não faz nada. */
  function restore() {
    if (!import.meta.client) return

    items.value = parseStoredHistory(readStorage(STORAGE_KEY))
    restored.value = true
  }

  /**
   * Mantém o histórico igual entre abas. Sem isso, uma aba aberta antes da outra salvar
   * gravaria a lista antiga por cima na próxima geração, apagando o que a outra salvou.
   * O evento "storage" só dispara nas outras abas, não na que fez a gravação.
   */
  function syncWithOtherTabs() {
    if (!import.meta.client) return

    window.addEventListener('storage', (event) => {
      // key null quer dizer que o localStorage inteiro foi limpo
      if (event.key === STORAGE_KEY || event.key === null) restore()
    })
  }

  /** Adiciona um QR Code no topo do histórico (sem duplicar) e salva. */
  function add(options: QrCodeOptions): QrCodeHistoryItem {
    const item = createHistoryItem(options)
    items.value = addToHistory(items.value, item)
    persist()
    return item
  }

  /** Remove um item do histórico e salva. */
  function remove(id: string) {
    items.value = items.value.filter(item => item.id !== id)
    persist()
  }

  /** Apaga o histórico inteiro. */
  function clear() {
    items.value = []
    persist()
  }

  /** Grava a lista atual no localStorage. */
  function persist() {
    if (!writeStorage(STORAGE_KEY, JSON.stringify(items.value))) {
      console.warn('[historico] não foi possível salvar o histórico neste navegador')
    }
  }

  return { items, restored, restore, syncWithOtherTabs, add, remove, clear }
})
