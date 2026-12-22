import type { QrCodeOptions, QrCodeOptionsInput, QrCodePreferences } from '#shared/types/qrcode'
import { DEFAULT_QR_CODE_OPTIONS, validateQrCodeOptions } from '#shared/utils/qrcode'

/** Separa das opções as configurações que podem virar padrão (tudo menos o conteúdo). */
export function pickPreferences(options: QrCodeOptions): QrCodePreferences {
  const { size, color, bgColor, format, ecc } = options
  return { size, color, bgColor, format, ecc }
}

/** Configurações de fábrica, usadas enquanto a pessoa não salvar as suas. */
export const FACTORY_PREFERENCES: Readonly<QrCodePreferences> = pickPreferences(DEFAULT_QR_CODE_OPTIONS)

/**
 * Confere e normaliza preferências (ex.: lidas do storage). Reaproveita a validação das opções;
 * como o conteúdo não faz parte das preferências, vai um texto fixo só para a validação rodar.
 */
export function validatePreferences(value: unknown): QrCodePreferences | null {
  if (typeof value !== 'object' || value === null) return null

  const result = validateQrCodeOptions({ ...(value as QrCodeOptionsInput), data: 'preferencias' })
  return result.valid ? pickPreferences(result.options) : null
}

/** Lê as preferências salvas (JSON). Dados corrompidos ou inválidos são ignorados. */
export function parseStoredPreferences(raw: string | null): QrCodePreferences | null {
  if (!raw) return null

  try {
    return validatePreferences(JSON.parse(raw))
  }
  catch {
    return null
  }
}

/** Compara duas preferências campo a campo. */
export function arePreferencesEqual(a: QrCodePreferences, b: QrCodePreferences): boolean {
  return a.size === b.size && a.color === b.color && a.bgColor === b.bgColor && a.format === b.format && a.ecc === b.ecc
}
