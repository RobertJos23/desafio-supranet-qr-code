import { describe, expect, test } from 'bun:test'
import type { ContactFields, QrCodeTemplateValues, WifiFields } from '../app/utils/qrcode-templates'
import {
  buildContactPayload,
  buildTemplatePayload,
  buildWifiPayload,
  createTemplateValues,
  describeQrCodeContent,
  normalizeUrl,
  validateTemplateFields
} from '../app/utils/qrcode-templates'

const wifi: WifiFields = { ssid: 'Escritório', password: 'senha1234', security: 'WPA', hidden: false }
const contact: ContactFields = { name: 'Maria Souza', phone: '+55 11 91234-5678', email: 'maria@empresa.com.br', organization: '' }

/** Valores dos templates com o Wi-Fi e o contato de exemplo, mudando só o que o teste precisar. */
function valuesWith(changes: Partial<QrCodeTemplateValues>): QrCodeTemplateValues {
  return { ...createTemplateValues(), wifi, contact, ...changes }
}

describe('normalizeUrl', () => {
  test('coloca https:// quando falta o protocolo', () => {
    expect(normalizeUrl('www.supranet.com.br')).toBe('https://www.supranet.com.br')
    expect(normalizeUrl('  supranet.com.br/contato ')).toBe('https://supranet.com.br/contato')
  })

  test('mantém o protocolo que já veio', () => {
    expect(normalizeUrl('http://exemplo.com')).toBe('http://exemplo.com')
    expect(normalizeUrl('HTTPS://exemplo.com')).toBe('HTTPS://exemplo.com')
  })

  test('vazio continua vazio', () => {
    expect(normalizeUrl('   ')).toBe('')
  })
})

describe('buildWifiPayload', () => {
  test('rede com senha', () => {
    expect(buildWifiPayload(wifi)).toBe('WIFI:T:WPA;S:Escritório;P:senha1234;;')
  })

  test('rede aberta não leva senha', () => {
    expect(buildWifiPayload({ ...wifi, security: 'nopass', password: 'ignorada' })).toBe('WIFI:T:nopass;S:Escritório;;')
  })

  test('rede oculta', () => {
    expect(buildWifiPayload({ ...wifi, hidden: true })).toBe('WIFI:T:WPA;S:Escritório;P:senha1234;H:true;;')
  })

  test('escapa os caracteres especiais do formato', () => {
    expect(buildWifiPayload({ ...wifi, ssid: 'Casa;1', password: 'a\\b,c:d"e' })).toBe('WIFI:T:WPA;S:Casa\\;1;P:a\\\\b\\,c\\:d\\"e;;')
  })

  test('sem nome da rede não gera nada', () => {
    expect(buildWifiPayload({ ...wifi, ssid: '' })).toBe('')
  })
})

describe('buildContactPayload', () => {
  test('monta o vCard com os campos preenchidos', () => {
    expect(buildContactPayload({ ...contact, organization: 'Supranet' })).toBe([
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Souza;Maria;;;',
      'FN:Maria Souza',
      'ORG:Supranet',
      'TEL;TYPE=CELL:+55 11 91234-5678',
      'EMAIL:maria@empresa.com.br',
      'END:VCARD'
    ].join('\n'))
  })

  test('deixa de fora os campos vazios e aceita nome de uma palavra', () => {
    expect(buildContactPayload({ name: ' Maria ', phone: '', email: 'maria@empresa.com.br', organization: '' })).toBe([
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:;Maria;;;',
      'FN:Maria',
      'EMAIL:maria@empresa.com.br',
      'END:VCARD'
    ].join('\n'))
  })

  test('escapa vírgula e ponto e vírgula', () => {
    expect(buildContactPayload({ ...contact, organization: 'Souza, Lima; Cia' })).toContain('ORG:Souza\\, Lima\\; Cia')
  })

  test('sem nome não gera nada', () => {
    expect(buildContactPayload({ ...contact, name: '  ' })).toBe('')
  })
})

describe('buildTemplatePayload', () => {
  test('usa o template escolhido', () => {
    const values = valuesWith({ text: 'texto livre', url: 'supranet.com.br' })
    expect(buildTemplatePayload('text', values)).toBe('texto livre')
    expect(buildTemplatePayload('url', values)).toBe('https://supranet.com.br')
    expect(buildTemplatePayload('wifi', values)).toStartWith('WIFI:')
    expect(buildTemplatePayload('contact', values)).toStartWith('BEGIN:VCARD')
  })
})

describe('describeQrCodeContent', () => {
  test('Wi-Fi mostra só o nome da rede, sem os escapes', () => {
    expect(describeQrCodeContent(buildWifiPayload({ ...wifi, ssid: 'Casa; 5G', password: 'a;b' }))).toBe('Wi-Fi: Casa; 5G')
  })

  test('contato mostra o nome', () => {
    expect(describeQrCodeContent(buildContactPayload({ ...contact, name: 'Souza, Maria' }))).toBe('Contato: Souza, Maria')
  })

  test('texto, URL e formatos incompletos continuam como estão', () => {
    expect(describeQrCodeContent('https://www.supranet.com.br')).toBe('https://www.supranet.com.br')
    expect(describeQrCodeContent('WIFI:T:WPA;;')).toBe('WIFI:T:WPA;;')
    expect(describeQrCodeContent('BEGIN:VCARD')).toBe('BEGIN:VCARD')
  })
})

describe('validateTemplateFields', () => {
  test('texto livre não tem campos próprios', () => {
    expect(validateTemplateFields('text', createTemplateValues())).toEqual({})
  })

  test('URL vazia ou inválida', () => {
    expect(validateTemplateFields('url', valuesWith({ url: '' }))).toEqual({ 'qr-url': 'Informe o endereço do site.' })
    expect(validateTemplateFields('url', valuesWith({ url: 'site com espaço' }))['qr-url']).toContain('Endereço inválido')
    expect(validateTemplateFields('url', valuesWith({ url: 'www.supranet.com.br' }))).toEqual({})
  })

  test('Wi-Fi sem nome e sem senha', () => {
    const errors = validateTemplateFields('wifi', valuesWith({ wifi: { ...wifi, ssid: '', password: '' } }))
    expect(Object.keys(errors)).toEqual(['qr-wifi-ssid', 'qr-wifi-password'])
  })

  test('senha WPA curta, WEP curta e rede aberta', () => {
    expect(validateTemplateFields('wifi', valuesWith({ wifi: { ...wifi, password: '1234567' } }))['qr-wifi-password']).toContain('pelo menos 8')
    expect(validateTemplateFields('wifi', valuesWith({ wifi: { ...wifi, security: 'WEP', password: '12345' } }))).toEqual({})
    expect(validateTemplateFields('wifi', valuesWith({ wifi: { ...wifi, security: 'nopass', password: '' } }))).toEqual({})
  })

  test('contato precisa de nome e de telefone ou e-mail', () => {
    const empty = { name: '', phone: '', email: '', organization: '' }
    expect(Object.keys(validateTemplateFields('contact', valuesWith({ contact: empty })))).toEqual(['qr-contact-name', 'qr-contact-phone'])
    expect(validateTemplateFields('contact', valuesWith({ contact: { ...contact, phone: '' } }))).toEqual({})
    expect(validateTemplateFields('contact', valuesWith({ contact: { ...contact, email: 'maria@' } }))['qr-contact-email']).toContain('E-mail inválido')
  })
})
