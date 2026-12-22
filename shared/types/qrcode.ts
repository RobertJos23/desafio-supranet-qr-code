/** Formatos de imagem oferecidos na aplicação (todos aceitos pela API do goQR.me). */
export type QrCodeFormat = 'png' | 'svg' | 'jpeg' | 'gif'

/** Nível de correção de erro: quanto maior, mais o QR Code continua legível se for danificado. */
export type QrCodeErrorCorrection = 'L' | 'M' | 'Q' | 'H'

/** Configurações usadas para gerar um QR Code. */
export interface QrCodeOptions {
  /** Conteúdo codificado: URL, texto livre etc. */
  data: string
  /** Largura e altura em pixels (o QR Code é sempre quadrado). */
  size: number
  /** Cor do QR Code no formato #rrggbb. */
  color: string
  /** Cor de fundo no formato #rrggbb. */
  bgColor: string
  format: QrCodeFormat
  ecc: QrCodeErrorCorrection
}

/** Configurações que a pessoa pode salvar como padrão do formulário: tudo menos o conteúdo. */
export type QrCodePreferences = Omit<QrCodeOptions, 'data'>

/** QR Code salvo no histórico. Guarda só as opções; a imagem é sempre pedida de novo à API. */
export interface QrCodeHistoryItem {
  id: string
  options: QrCodeOptions
  /** Data de criação em ISO 8601. */
  createdAt: string
}

export interface QrCodeValidationError {
  field: keyof QrCodeOptions
  message: string
}

export type QrCodeValidationResult =
  | { valid: true, options: QrCodeOptions }
  | { valid: false, errors: QrCodeValidationError[] }

/** Formato aceito pela validação: opções do formulário ou parâmetros soltos vindos da query string. */
export type QrCodeOptionsInput = Partial<Record<keyof QrCodeOptions, unknown>>
