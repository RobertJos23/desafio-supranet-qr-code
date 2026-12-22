import { describe, expect, test } from 'bun:test'
import type { QrCodeOptions } from '../shared/types/qrcode'
import { buildGoQrUrl, toGoQrColor } from '../shared/utils/goqr'

const BASE_URL = 'https://api.qrserver.com/v1/create-qr-code/'

const options: QrCodeOptions = {
  data: 'https://www.supranet.com.br',
  size: 300,
  color: '#1d4ed8',
  bgColor: '#ffffff',
  format: 'svg',
  ecc: 'H'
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
