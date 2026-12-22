import { describe, expect, test } from 'bun:test'
import type { QrCodeOptionsInput } from '../shared/types/qrcode'
import { DEFAULT_QR_CODE_OPTIONS, getByteLength, normalizeHexColor, validateQrCodeOptions } from '../shared/utils/qrcode'

const validInput: QrCodeOptionsInput = { ...DEFAULT_QR_CODE_OPTIONS, data: 'https://www.supranet.com.br' }

/** Valida e devolve só a lista de erros (vazia quando as opções são válidas). */
function errorsOf(input: QrCodeOptionsInput) {
  const result = validateQrCodeOptions(input)
  return result.valid ? [] : result.errors
}

/** Campos que deram erro, para as asserções ficarem curtas. */
function fieldsWithError(input: QrCodeOptionsInput) {
  return errorsOf(input).map(error => error.field)
}

describe('normalizeHexColor', () => {
  test('aceita a cor com ou sem # e devolve em minúsculas', () => {
    expect(normalizeHexColor('#1D4ED8')).toBe('#1d4ed8')
    expect(normalizeHexColor('1d4ed8')).toBe('#1d4ed8')
  })

  test('expande a forma curta', () => {
    expect(normalizeHexColor('#F0a')).toBe('#ff00aa')
  })

  test('ignora espaços nas pontas', () => {
    expect(normalizeHexColor('  #000000 ')).toBe('#000000')
  })

  test('recusa o que não é hexadecimal', () => {
    for (const value of ['', '#', '#12345', '#1234567', 'red', '#ggg', 'rgb(0, 0, 0)']) {
      expect(normalizeHexColor(value)).toBeNull()
    }
  })
})

describe('getByteLength', () => {
  test('conta os bytes em UTF-8, não os caracteres', () => {
    expect(getByteLength('a')).toBe(1)
    expect(getByteLength('ç')).toBe(2)
    expect(getByteLength('€')).toBe(3)
    expect(getByteLength('😀')).toBe(4)
  })
})

describe('validateQrCodeOptions', () => {
  test('aceita opções válidas e devolve os valores normalizados', () => {
    expect(validateQrCodeOptions({ ...validInput, size: '500', color: '#1D4ED8', bgColor: 'fff' })).toEqual({
      valid: true,
      options: {
        data: 'https://www.supranet.com.br',
        size: 500,
        color: '#1d4ed8',
        bgColor: '#ffffff',
        format: 'png',
        ecc: 'M'
      }
    })
  })

  test('conteúdo vazio, só com espaços ou ausente', () => {
    expect(fieldsWithError({ ...validInput, data: '' })).toEqual(['data'])
    expect(fieldsWithError({ ...validInput, data: '   ' })).toEqual(['data'])
    expect(fieldsWithError({ ...validInput, data: undefined })).toEqual(['data'])
  })

  test('conteúdo com até 900 caracteres passa, acima disso não', () => {
    expect(fieldsWithError({ ...validInput, data: 'a'.repeat(900) })).toEqual([])
    expect(fieldsWithError({ ...validInput, data: 'a'.repeat(901) })).toEqual(['data'])
  })

  test('tamanho precisa ser um inteiro entre 10 e 1000', () => {
    for (const size of [10, 1000, '300']) {
      expect(fieldsWithError({ ...validInput, size })).toEqual([])
    }
    for (const size of [9, 1001, 300.5, 'abc', '', null]) {
      expect(fieldsWithError({ ...validInput, size })).toEqual(['size'])
    }
  })

  test('cores que não são hexadecimais', () => {
    expect(fieldsWithError({ ...validInput, color: 'azul' })).toEqual(['color'])
    expect(fieldsWithError({ ...validInput, bgColor: '#12' })).toEqual(['bgColor'])
  })

  test('cor do QR Code igual à do fundo, mesmo escrita de outro jeito', () => {
    const errors = errorsOf({ ...validInput, color: '#FFF', bgColor: 'ffffff' })
    expect(errors.map(error => error.field)).toEqual(['color'])
    expect(errors.map(error => error.message).join()).toContain('diferente da cor de fundo')
  })

  test('formato e nível de correção fora da lista', () => {
    // EPS também é aceito pela API, mas o navegador não consegue mostrar
    expect(fieldsWithError({ ...validInput, format: 'eps' })).toEqual(['format'])
    expect(fieldsWithError({ ...validInput, format: 'bmp' })).toEqual(['format'])
    expect(fieldsWithError({ ...validInput, ecc: 'X' })).toEqual(['ecc'])
    expect(fieldsWithError({ ...validInput, ecc: 'm' })).toEqual(['ecc'])
  })

  test('conteúdo que não cabe em bytes no nível de correção escolhido', () => {
    // "ç" ocupa 2 bytes: 634 dão 1268 bytes, o máximo que o goQR.me aceita no nível H
    expect(fieldsWithError({ ...validInput, data: 'ç'.repeat(634), ecc: 'H' })).toEqual([])
    expect(fieldsWithError({ ...validInput, data: 'ç'.repeat(635), ecc: 'H' })).toEqual(['data'])
    expect(fieldsWithError({ ...validInput, data: 'ç'.repeat(635), ecc: 'L' })).toEqual([])
    // Sem acento, os 900 caracteres cabem até no nível H
    expect(fieldsWithError({ ...validInput, data: 'a'.repeat(900), ecc: 'H' })).toEqual([])
  })

  test('a mensagem de conteúdo grande demais diz quanto ocupa e quanto cabe', () => {
    const [error] = errorsOf({ ...validInput, data: 'ç'.repeat(900), ecc: 'H' })
    expect(error?.message).toContain('1800 bytes')
    expect(error?.message).toContain('até 1268')
  })

  test('devolve todos os erros de uma vez', () => {
    expect(fieldsWithError({})).toEqual(['data', 'size', 'color', 'bgColor', 'format', 'ecc'])
  })
})
