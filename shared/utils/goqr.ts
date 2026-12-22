import type { QrCodeFormat, QrCodeOptions } from '../types/qrcode'

/** Content-Type que a API devolve para cada formato pedido. */
const GOQR_CONTENT_TYPES: Record<QrCodeFormat, string> = {
  png: 'image/png',
  svg: 'image/svg+xml',
  jpeg: 'image/jpeg',
  gif: 'image/gif'
}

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

/**
 * Reconhece a imagem de erro do goQR.me. Quando não consegue gerar o QR Code (ex.: conteúdo grande
 * demais), a API responde 200 com um PNG de 200x200 escrito "ERROR", seja qual for o formato pedido.
 * Ela é identificada pelo tipo diferente do pedido ou, no PNG, pela largura diferente da pedida.
 */
export function isGoQrErrorImage(options: QrCodeOptions, contentType: string, body: Uint8Array): boolean {
  if (!contentType.startsWith(GOQR_CONTENT_TYPES[options.format])) return true
  if (options.format !== 'png') return false

  // No PNG a largura fica nos bytes 16 a 19, dentro do cabeçalho IHDR
  if (body.byteLength < 24) return true
  const width = new DataView(body.buffer, body.byteOffset, body.byteLength).getUint32(16)
  return width !== options.size
}
