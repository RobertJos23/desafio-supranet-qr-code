import type {
  QrCodeErrorCorrection,
  QrCodeFormat,
  QrCodeOptions,
  QrCodeOptionsInput,
  QrCodeValidationError,
  QrCodeValidationResult
} from '../types/qrcode'

export const QR_CODE_FORMATS: readonly QrCodeFormat[] = ['png', 'svg', 'jpeg', 'gif']

export const QR_CODE_ERROR_CORRECTIONS: readonly QrCodeErrorCorrection[] = ['L', 'M', 'Q', 'H']

/** Tamanhos oferecidos no formulário, em pixels. */
export const QR_CODE_SIZE_PRESETS: readonly number[] = [150, 300, 500, 1000]

/**
 * Limites da API do goQR.me: o tamanho vai de 10 a 1000 px nos formatos de imagem e,
 * pela documentação, o conteúdo pode ter até 900 caracteres.
 */
export const QR_CODE_LIMITS = {
  minSize: 10,
  maxSize: 1000,
  maxDataLength: 900
} as const

/**
 * Quantos bytes de conteúdo o goQR.me consegue codificar em cada nível de correção (medido na API).
 * Acentos e emojis ocupam de 2 a 4 bytes em UTF-8, então 900 caracteres nem sempre cabem.
 * Quando não cabe, a API não dá erro: devolve com status 200 uma imagem escrita "ERROR".
 */
export const QR_CODE_MAX_BYTES: Readonly<Record<QrCodeErrorCorrection, number>> = {
  L: 2938,
  M: 2319,
  Q: 1655,
  H: 1268
}

export const DEFAULT_QR_CODE_OPTIONS: Readonly<QrCodeOptions> = {
  data: '',
  size: 300,
  color: '#000000',
  bgColor: '#ffffff',
  format: 'png',
  ecc: 'M'
}

const HEX_COLOR_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i

/**
 * Normaliza uma cor hexadecimal para #rrggbb em minúsculas.
 * Aceita com ou sem "#" e a forma curta (#f00). Retorna null se não for uma cor válida.
 */
export function normalizeHexColor(value: string): string | null {
  const match = HEX_COLOR_PATTERN.exec(value.trim())
  if (!match?.[1]) return null

  const hex = match[1].toLowerCase()
  const fullHex = hex.length === 3 ? [...hex].map(char => char + char).join('') : hex
  return `#${fullHex}`
}

/** Tamanho do texto em bytes UTF-8, que é como ele vai codificado dentro do QR Code. */
export function getByteLength(text: string): number {
  return new TextEncoder().encode(text).length
}

/** Verifica se o valor é um dos formatos de imagem suportados. */
export function isQrCodeFormat(value: unknown): value is QrCodeFormat {
  return QR_CODE_FORMATS.includes(value as QrCodeFormat)
}

/** Verifica se o valor é um nível de correção de erro válido. */
export function isQrCodeErrorCorrection(value: unknown): value is QrCodeErrorCorrection {
  return QR_CODE_ERROR_CORRECTIONS.includes(value as QrCodeErrorCorrection)
}

/**
 * Valida as opções do QR Code. É usada no formulário e no endpoint /api/qrcode, por isso
 * aceita valores soltos (ex.: o tamanho chega como string da query) e devolve as opções já
 * normalizadas ou a lista de erros com mensagens prontas para mostrar ao usuário.
 */
export function validateQrCodeOptions(input: QrCodeOptionsInput): QrCodeValidationResult {
  const errors: QrCodeValidationError[] = []
  const addError = (field: keyof QrCodeOptions, message: string) => errors.push({ field, message })

  const data = typeof input.data === 'string' ? input.data : ''
  if (!data.trim()) {
    addError('data', 'Informe o conteúdo do QR Code.')
  }
  else if (data.length > QR_CODE_LIMITS.maxDataLength) {
    addError('data', `O conteúdo pode ter no máximo ${QR_CODE_LIMITS.maxDataLength} caracteres.`)
  }

  const size = typeof input.size === 'number' || typeof input.size === 'string' ? Number(input.size) : Number.NaN
  if (!Number.isInteger(size) || size < QR_CODE_LIMITS.minSize || size > QR_CODE_LIMITS.maxSize) {
    addError('size', `O tamanho deve ser um número inteiro entre ${QR_CODE_LIMITS.minSize} e ${QR_CODE_LIMITS.maxSize} pixels.`)
  }

  const color = typeof input.color === 'string' ? normalizeHexColor(input.color) : null
  if (!color) {
    addError('color', 'Cor do QR Code inválida. Use o formato hexadecimal, por exemplo #000000.')
  }

  const bgColor = typeof input.bgColor === 'string' ? normalizeHexColor(input.bgColor) : null
  if (!bgColor) {
    addError('bgColor', 'Cor de fundo inválida. Use o formato hexadecimal, por exemplo #ffffff.')
  }

  if (color && color === bgColor) {
    addError('color', 'A cor do QR Code precisa ser diferente da cor de fundo, senão ele não pode ser lido.')
  }

  const format = isQrCodeFormat(input.format) ? input.format : null
  if (!format) {
    addError('format', `Formato inválido. Use um destes: ${QR_CODE_FORMATS.join(', ')}.`)
  }

  const ecc = isQrCodeErrorCorrection(input.ecc) ? input.ecc : null
  if (!ecc) {
    addError('ecc', 'Nível de correção inválido. Use L, M, Q ou H.')
  }

  const dataBytes = getByteLength(data)
  if (ecc && data.trim() && data.length <= QR_CODE_LIMITS.maxDataLength && dataBytes > QR_CODE_MAX_BYTES[ecc]) {
    addError('data', `O conteúdo ocupa ${dataBytes} bytes e a correção de erro ${ecc} comporta até ${QR_CODE_MAX_BYTES[ecc]} (acentos e emojis ocupam mais). Diminua o texto ou escolha uma correção menor.`)
  }

  // As checagens de null repetidas aqui servem só para o TypeScript estreitar os tipos
  if (errors.length > 0 || !color || !bgColor || !format || !ecc) {
    return { valid: false, errors }
  }

  return { valid: true, options: { data, size, color, bgColor, format, ecc } }
}
