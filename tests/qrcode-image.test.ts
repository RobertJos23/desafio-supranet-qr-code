import { describe, expect, test } from 'bun:test'
import type { QrCodeOptions } from '../shared/types/qrcode'
import { buildQrCodeApiPath, buildQrCodeFileName } from '../app/utils/qrcode-image'

const options: QrCodeOptions = {
  data: 'https://www.supranet.com.br',
  size: 300,
  color: '#000000',
  bgColor: '#ffffff',
  format: 'png',
  ecc: 'M'
}

describe('buildQrCodeApiPath', () => {
  test('aponta para o endpoint interno com todas as opções', () => {
    const url = new URL(buildQrCodeApiPath(options), 'http://localhost')

    expect(url.pathname).toBe('/api/qrcode')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      data: 'https://www.supranet.com.br',
      size: '300',
      color: '#000000',
      bgColor: '#ffffff',
      format: 'png',
      ecc: 'M'
    })
  })

  test('codifica caracteres especiais do conteúdo', () => {
    const data = 'a&b=c #d'
    const url = new URL(buildQrCodeApiPath({ ...options, data }), 'http://localhost')
    expect(url.searchParams.get('data')).toBe(data)
  })
})

describe('buildQrCodeFileName', () => {
  test('usa o conteúdo sem o protocolo, o tamanho e a extensão', () => {
    expect(buildQrCodeFileName(options)).toBe('qrcode-www-supranet-com-br-300px.png')
  })

  test('tira acentos e troca o que não for letra ou número por hífen', () => {
    expect(buildQrCodeFileName({ ...options, data: 'Promoção de Verão!!' })).toBe('qrcode-promocao-de-verao-300px.png')
  })

  test('usa a extensão de cada formato (jpeg vira .jpg)', () => {
    expect(buildQrCodeFileName({ ...options, format: 'jpeg' })).toEndWith('-300px.jpg')
    expect(buildQrCodeFileName({ ...options, format: 'svg', size: 1000 })).toEndWith('-1000px.svg')
    expect(buildQrCodeFileName({ ...options, format: 'gif' })).toEndWith('.gif')
  })

  test('corta conteúdos longos sem deixar hífen sobrando', () => {
    expect(buildQrCodeFileName({ ...options, data: 'palavra '.repeat(20) }))
      .toBe('qrcode-palavra-palavra-palavra-palavra-palavra-300px.png')
  })

  test('conteúdo sem letras nem números gera um nome genérico', () => {
    expect(buildQrCodeFileName({ ...options, data: '???' })).toBe('qrcode-300px.png')
  })

  test('Wi-Fi e contato usam a descrição, sem a senha da rede', () => {
    expect(buildQrCodeFileName({ ...options, data: 'WIFI:T:WPA;S:Escritório;P:senha1234;;' })).toBe('qrcode-wi-fi-escritorio-300px.png')
    expect(buildQrCodeFileName({ ...options, data: 'BEGIN:VCARD\nVERSION:3.0\nFN:Maria Souza\nEND:VCARD' })).toBe('qrcode-contato-maria-souza-300px.png')
  })
})
