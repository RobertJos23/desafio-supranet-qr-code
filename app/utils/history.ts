import type { QrCodeHistoryItem, QrCodeOptions, QrCodeOptionsInput } from '#shared/types/qrcode'
import { validateQrCodeOptions } from '#shared/utils/qrcode'

/** Quantidade máxima de QR Codes guardados no histórico. */
export const HISTORY_LIMIT = 10

/** Gera uma chave que identifica um QR Code pelas opções (usada para não duplicar itens). */
export function getQrCodeOptionsKey(options: QrCodeOptions): string {
  return JSON.stringify([options.data, options.size, options.color, options.bgColor, options.format, options.ecc])
}

/** Cria um item de histórico com as opções usadas na geração. */
export function createHistoryItem(options: QrCodeOptions, createdAt = new Date()): QrCodeHistoryItem {
  return { id: createHistoryId(), options: { ...options }, createdAt: createdAt.toISOString() }
}

/**
 * Coloca o item no topo do histórico. Se já existir um QR Code com as mesmas opções,
 * o antigo sai da lista para não ficar duplicado. A lista é cortada no limite.
 */
export function addToHistory(items: readonly QrCodeHistoryItem[], item: QrCodeHistoryItem, limit = HISTORY_LIMIT): QrCodeHistoryItem[] {
  const key = getQrCodeOptionsKey(item.options)
  const others = items.filter(current => getQrCodeOptionsKey(current.options) !== key)
  return [item, ...others].slice(0, limit)
}

/** Confere se um valor lido do storage tem o formato de um item de histórico válido. */
export function isQrCodeHistoryItem(value: unknown): value is QrCodeHistoryItem {
  if (typeof value !== 'object' || value === null) return false

  const { id, createdAt, options } = value as Record<string, unknown>
  return typeof id === 'string'
    && typeof createdAt === 'string'
    && !Number.isNaN(Date.parse(createdAt))
    && typeof options === 'object'
    && options !== null
    && validateQrCodeOptions(options as QrCodeOptionsInput).valid
}

/**
 * Lê o histórico salvo (JSON) e devolve só os itens válidos. Dados corrompidos ou num
 * formato antigo são descartados em vez de quebrar a tela.
 */
export function parseStoredHistory(raw: string | null): QrCodeHistoryItem[] {
  if (!raw) return []

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  }
  catch {
    return []
  }

  return Array.isArray(parsed) ? parsed.filter(isQrCodeHistoryItem).slice(0, HISTORY_LIMIT) : []
}

/** Gera um id único. O crypto.randomUUID só existe em contexto seguro (https ou localhost). */
function createHistoryId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
