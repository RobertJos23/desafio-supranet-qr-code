import type { QrCodeOptions, QrCodeOptionsInput, QrCodeValidationResult } from '#shared/types/qrcode'
import { DEFAULT_QR_CODE_OPTIONS, validateQrCodeOptions } from '#shared/utils/qrcode'
import { toQrCodeSearchParams } from './qrcode-image'

const OPTION_KEYS: readonly (keyof QrCodeOptions)[] = ['data', 'size', 'color', 'bgColor', 'format', 'ecc']

/**
 * Monta o link que abre o app já com este QR Code, ex.: https://site/?data=...&size=300...
 * São os mesmos parâmetros do /api/qrcode, então quem abrir vê exatamente a mesma imagem.
 */
export function buildShareUrl(pageUrl: string, options: QrCodeOptions): string {
  const url = new URL(pageUrl)
  url.search = toQrCodeSearchParams(options).toString()
  url.hash = ''
  return url.toString()
}

/**
 * Lê as opções de um link compartilhado a partir da query da página. Devolve null quando a
 * página foi aberta sem link (sem o parâmetro "data"). O que faltar no link usa o valor padrão,
 * e o resultado passa pela mesma validação do formulário, porque o link pode ter sido editado à mão.
 */
export function parseSharedQrCode(query: Record<string, unknown>): QrCodeValidationResult | null {
  if (firstQueryValue(query.data) === undefined) return null

  const input: QrCodeOptionsInput = { ...DEFAULT_QR_CODE_OPTIONS }
  for (const key of OPTION_KEYS) {
    const value = firstQueryValue(query[key])
    if (value !== undefined) input[key] = value
  }
  return validateQrCodeOptions(input)
}

/** Na query do Vue Router um parâmetro pode vir repetido (array) ou sem valor (null); fica o primeiro texto. */
function firstQueryValue(value: unknown): string | undefined {
  const first = Array.isArray(value) ? value[0] : value
  return typeof first === 'string' ? first : undefined
}
