import type { QrCodeFormat, QrCodeOptions } from '#shared/types/qrcode'
import { describeQrCodeContent } from './qrcode-templates'

const FILE_EXTENSIONS: Record<QrCodeFormat, string> = {
  png: 'png',
  svg: 'svg',
  jpeg: 'jpg',
  gif: 'gif'
}

/** Converte as opções nos parâmetros de query usados pelo /api/qrcode e pelo link compartilhável. */
export function toQrCodeSearchParams(options: QrCodeOptions): URLSearchParams {
  return new URLSearchParams({
    data: options.data,
    size: String(options.size),
    color: options.color,
    bgColor: options.bgColor,
    format: options.format,
    ecc: options.ecc
  })
}

/** Monta a URL do endpoint interno /api/qrcode para as opções informadas. */
export function buildQrCodeApiPath(options: QrCodeOptions): string {
  return `/api/qrcode?${toQrCodeSearchParams(options).toString()}`
}

/**
 * Sugere um nome de arquivo para o download a partir do conteúdo, ex.: qrcode-supranet-com-br-300px.png
 * Wi-Fi e contato usam a descrição (qrcode-wi-fi-escritorio-300px.png), para a senha não ir no nome.
 */
export function buildQrCodeFileName(options: QrCodeOptions): string {
  const slug = describeQrCodeContent(options.data)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40)
    .replace(/^-+|-+$/g, '')

  return `qrcode${slug ? `-${slug}` : ''}-${options.size}px.${FILE_EXTENSIONS[options.format]}`
}
