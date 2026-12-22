import type { QrCodeFormat, QrCodeOptions } from '#shared/types/qrcode'

const FILE_EXTENSIONS: Record<QrCodeFormat, string> = {
  png: 'png',
  svg: 'svg',
  jpeg: 'jpg',
  gif: 'gif'
}

/** Monta a URL do endpoint interno /api/qrcode para as opções informadas. */
export function buildQrCodeApiPath(options: QrCodeOptions): string {
  const query = new URLSearchParams({
    data: options.data,
    size: String(options.size),
    color: options.color,
    bgColor: options.bgColor,
    format: options.format,
    ecc: options.ecc
  })
  return `/api/qrcode?${query.toString()}`
}

/** Sugere um nome de arquivo para o download a partir do conteúdo, ex.: qrcode-supranet-com-br-300px.png */
export function buildQrCodeFileName(options: QrCodeOptions): string {
  const slug = options.data
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-+|-+$/g, '')

  return `qrcode${slug ? `-${slug}` : ''}-${options.size}px.${FILE_EXTENSIONS[options.format]}`
}
