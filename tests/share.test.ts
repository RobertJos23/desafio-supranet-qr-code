import { describe, expect, test } from 'bun:test'
import type { QrCodeOptions } from '../shared/types/qrcode'
import { DEFAULT_QR_CODE_OPTIONS } from '../shared/utils/qrcode'
import { buildShareUrl, parseSharedQrCode } from '../app/utils/share'

const options: QrCodeOptions = {
  data: 'Olá & até já? #1',
  size: 500,
  color: '#1d4ed8',
  bgColor: '#ffffff',
  format: 'svg',
  ecc: 'H'
}

describe('buildShareUrl', () => {
  test('troca a query e o hash da página pelas opções do QR Code', () => {
    const url = new URL(buildShareUrl('http://localhost:3000/?data=antigo#topo', options))
    expect(url.origin + url.pathname).toBe('http://localhost:3000/')
    expect(url.hash).toBe('')
    expect(url.searchParams.get('data')).toBe(options.data)
    expect(url.searchParams.get('size')).toBe('500')
    expect(url.searchParams.get('color')).toBe('#1d4ed8')
    expect(url.searchParams.get('format')).toBe('svg')
    expect(url.searchParams.get('ecc')).toBe('H')
  })

  test('o link gerado volta para as mesmas opções', () => {
    const url = new URL(buildShareUrl('https://exemplo.com.br/', options))
    const result = parseSharedQrCode(Object.fromEntries(url.searchParams))
    expect(result).toEqual({ valid: true, options })
  })
})

describe('parseSharedQrCode', () => {
  test('sem o parâmetro data a página não veio de um link', () => {
    expect(parseSharedQrCode({})).toBeNull()
    expect(parseSharedQrCode({ size: '300' })).toBeNull()
    expect(parseSharedQrCode({ data: null })).toBeNull()
  })

  test('o que faltar no link usa o valor padrão', () => {
    expect(parseSharedQrCode({ data: 'https://www.supranet.com.br' })).toEqual({
      valid: true,
      options: { ...DEFAULT_QR_CODE_OPTIONS, data: 'https://www.supranet.com.br' }
    })
  })

  test('parâmetro repetido usa o primeiro valor', () => {
    const result = parseSharedQrCode({ data: ['primeiro', 'segundo'], size: ['150', '1000'] })
    expect(result?.valid && result.options.data).toBe('primeiro')
    expect(result?.valid && result.options.size).toBe(150)
  })

  test('link editado com valor inválido não passa na validação', () => {
    const result = parseSharedQrCode({ data: 'teste', size: '5000', format: 'bmp' })
    expect(result?.valid).toBe(false)
    if (result && !result.valid) {
      expect(result.errors.map(error => error.field)).toEqual(['size', 'format'])
    }
  })

  test('link com o conteúdo vazio é inválido', () => {
    expect(parseSharedQrCode({ data: '' })?.valid).toBe(false)
  })
})
