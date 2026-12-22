import type { QrCodeOptions } from '../types/qrcode'

/** Converte uma cor #rrggbb para o formato que a API do goQR.me espera (hexadecimal sem o "#"). */
export function toGoQrColor(hexColor: string): string {
  return hexColor.replace(/^#/, '')
}

/**
 * Monta a URL de criação de QR Code do goQR.me a partir das opções escolhidas.
 * Parâmetros documentados em https://goqr.me/api/doc/create-qr-code/
 */
export function buildGoQrUrl(baseUrl: string, options: QrCodeOptions): string {
  const url = new URL(baseUrl)
  url.searchParams.set('data', options.data)
  url.searchParams.set('size', `${options.size}x${options.size}`)
  url.searchParams.set('color', toGoQrColor(options.color))
  url.searchParams.set('bgcolor', toGoQrColor(options.bgColor))
  url.searchParams.set('format', options.format)
  url.searchParams.set('ecc', options.ecc)
  return url.toString()
}
