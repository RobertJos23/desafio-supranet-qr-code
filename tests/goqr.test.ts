import { describe, expect, test } from 'bun:test'
import type { QrCodeOptions } from '../shared/types/qrcode'
import { buildGoQrUrl, isGoQrErrorImage, toGoQrColor } from '../shared/utils/goqr'

const BASE_URL = 'https://api.qrserver.com/v1/create-qr-code/'

const options: QrCodeOptions = {
  data: 'https://www.supranet.com.br',
  size: 300,
  color: '#1d4ed8',
  bgColor: '#ffffff',
  format: 'svg',
  ecc: 'H'
}

/** Monta só o começo de um PNG (assinatura e cabeçalho IHDR) com a largura informada. */
function pngHeader(width: number): Uint8Array {
  const bytes = new Uint8Array(24)
  const view = new DataView(bytes.buffer)
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  view.setUint32(8, 13)
  bytes.set([0x49, 0x48, 0x44, 0x52], 12)
  view.setUint32(16, width)
  view.setUint32(20, width)
  return bytes
}

describe('toGoQrColor', () => {
  test('tira o # da cor', () => {
    expect(toGoQrColor('#1d4ed8')).toBe('1d4ed8')
  })
})

describe('buildGoQrUrl', () => {
  test('monta a URL com os parâmetros que a API espera', () => {
    const url = new URL(buildGoQrUrl(BASE_URL, options))

    expect(`${url.origin}${url.pathname}`).toBe(BASE_URL)
    expect(Object.fromEntries(url.searchParams)).toEqual({
      data: 'https://www.supranet.com.br',
      size: '300x300',
      color: '1d4ed8',
      bgcolor: 'ffffff',
      format: 'svg',
      ecc: 'H'
    })
  })

  test('codifica o conteúdo para não quebrar a URL', () => {
    const data = 'Olá, mundo! a+b & c = 100% #1'
    const url = buildGoQrUrl(BASE_URL, { ...options, data })

    // Um "#" solto viraria âncora e um "&" solto abriria outro parâmetro, cortando o conteúdo
    expect(url).not.toContain('#')
    expect(new URL(url).searchParams.get('data')).toBe(data)
  })
})

describe('isGoQrErrorImage', () => {
  const png: QrCodeOptions = { ...options, format: 'png', size: 300 }

  test('aceita o QR Code normal', () => {
    expect(isGoQrErrorImage(png, 'image/png', pngHeader(300))).toBe(false)
    expect(isGoQrErrorImage(options, 'image/svg+xml', new Uint8Array(0))).toBe(false)
  })

  test('reconhece a imagem de erro de 200x200 quando o pedido era outro tamanho', () => {
    expect(isGoQrErrorImage(png, 'image/png', pngHeader(200))).toBe(true)
  })

  test('reconhece a imagem de erro, que sempre vem em PNG, quando o pedido era outro formato', () => {
    expect(isGoQrErrorImage(options, 'image/png', pngHeader(200))).toBe(true)
    expect(isGoQrErrorImage({ ...options, format: 'jpeg' }, 'image/png', pngHeader(200))).toBe(true)
  })

  test('PNG cortado também conta como erro', () => {
    expect(isGoQrErrorImage(png, 'image/png', new Uint8Array(10))).toBe(true)
  })
})
