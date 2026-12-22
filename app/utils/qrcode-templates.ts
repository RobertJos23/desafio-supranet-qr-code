/** Tipos de conteúdo que o formulário oferece, cada um com os seus campos. */
export type QrCodeTemplateId = 'text' | 'url' | 'wifi' | 'contact'

/** Tipo de segurança da rede no formato do QR Code de Wi-Fi ("nopass" é rede aberta). */
export type WifiSecurity = 'WPA' | 'WEP' | 'nopass'

export interface WifiFields {
  /** Nome da rede. */
  ssid: string
  password: string
  security: WifiSecurity
  /** Rede que não aparece na lista do celular. */
  hidden: boolean
}

export interface ContactFields {
  name: string
  phone: string
  email: string
  organization: string
}

/** O que foi digitado em cada template. Cada um guarda o seu, então trocar de tipo não apaga nada. */
export interface QrCodeTemplateValues {
  text: string
  url: string
  wifi: WifiFields
  contact: ContactFields
}

/** Ids dos campos dos templates. São os mesmos ids dos inputs, para dar foco no campo com erro. */
export type TemplateFieldId
  = | 'qr-url'
    | 'qr-wifi-ssid'
    | 'qr-wifi-password'
    | 'qr-contact-name'
    | 'qr-contact-phone'
    | 'qr-contact-email'

export type TemplateFieldErrors = Partial<Record<TemplateFieldId, string>>

export const QR_CODE_TEMPLATES: readonly { id: QrCodeTemplateId, label: string }[] = [
  { id: 'text', label: 'Texto' },
  { id: 'url', label: 'URL' },
  { id: 'wifi', label: 'Wi-Fi' },
  { id: 'contact', label: 'Contato' }
]

/** Senha de rede WPA tem de 8 a 63 caracteres. */
const WPA_MIN_PASSWORD_LENGTH = 8

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Valores iniciais dos templates. O texto livre começa com o conteúdo que já estiver no formulário. */
export function createTemplateValues(text = ''): QrCodeTemplateValues {
  return {
    text,
    url: '',
    wifi: { ssid: '', password: '', security: 'WPA', hidden: false },
    contact: { name: '', phone: '', email: '', organization: '' }
  }
}

/** Monta o conteúdo do QR Code a partir do template escolhido. */
export function buildTemplatePayload(template: QrCodeTemplateId, values: QrCodeTemplateValues): string {
  switch (template) {
    case 'text': return values.text
    case 'url': return normalizeUrl(values.url)
    case 'wifi': return buildWifiPayload(values.wifi)
    case 'contact': return buildContactPayload(values.contact)
  }
}

/** Coloca https:// quando a pessoa digita só o endereço (ex.: www.supranet.com.br). */
export function normalizeUrl(value: string): string {
  const url = value.trim()
  if (!url) return ''
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(url) ? url : `https://${url}`
}

/**
 * Texto do QR Code de Wi-Fi, que a câmera do Android e do iPhone entende,
 * ex.: WIFI:T:WPA;S:minha rede;P:senha123;;
 * Se o nome ou a senha tiverem \ ; , : ou ", eles vão escapados com uma barra antes.
 */
export function buildWifiPayload(wifi: WifiFields): string {
  if (!wifi.ssid) return ''

  const parts = [`T:${wifi.security}`, `S:${escapeWifiValue(wifi.ssid)}`]
  if (wifi.security !== 'nopass') parts.push(`P:${escapeWifiValue(wifi.password)}`)
  if (wifi.hidden) parts.push('H:true')
  return `WIFI:${parts.join(';')};;`
}

/**
 * Cartão de contato no formato vCard 3.0, que o celular oferece para salvar na agenda.
 * Os campos vazios ficam de fora.
 */
export function buildContactPayload(contact: ContactFields): string {
  const name = contact.name.trim().replace(/\s+/g, ' ')
  if (!name) return ''

  // O campo N separa sobrenome e nome; aqui a última palavra vira o sobrenome
  const words = name.split(' ')
  const familyName = words.length > 1 ? words.pop() ?? '' : ''
  const givenName = words.join(' ')

  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeVCardValue(familyName)};${escapeVCardValue(givenName)};;;`,
    `FN:${escapeVCardValue(name)}`
  ]
  if (contact.organization.trim()) lines.push(`ORG:${escapeVCardValue(contact.organization.trim())}`)
  if (contact.phone.trim()) lines.push(`TEL;TYPE=CELL:${escapeVCardValue(contact.phone.trim())}`)
  if (contact.email.trim()) lines.push(`EMAIL:${escapeVCardValue(contact.email.trim())}`)
  lines.push('END:VCARD')
  return lines.join('\n')
}

/**
 * Descrição curta do conteúdo, para a legenda, o histórico e o nome do arquivo. Wi-Fi e contato
 * viram "Wi-Fi: nome da rede" e "Contato: nome", sem mostrar o texto técnico (nem a senha da rede).
 */
export function describeQrCodeContent(data: string): string {
  if (data.startsWith('WIFI:')) {
    const ssid = /(?:^WIFI:|;)S:((?:\\.|[^\\;])*)/.exec(data)?.[1]
    if (ssid) return `Wi-Fi: ${ssid.replace(/\\(.)/g, '$1')}`
  }

  if (data.startsWith('BEGIN:VCARD')) {
    const name = /^FN:(.*)$/m.exec(data)?.[1]?.trim()
    if (name) return `Contato: ${name.replace(/\\n/g, ' ').replace(/\\(.)/g, '$1')}`
  }

  return data
}

/** Confere os campos do template escolhido. Os erros vêm na ordem em que os campos aparecem na tela. */
export function validateTemplateFields(template: QrCodeTemplateId, values: QrCodeTemplateValues): TemplateFieldErrors {
  const errors: TemplateFieldErrors = {}

  if (template === 'url') {
    const url = normalizeUrl(values.url)
    if (!url) errors['qr-url'] = 'Informe o endereço do site.'
    else if (!isWebUrl(url)) errors['qr-url'] = 'Endereço inválido. Exemplo: https://www.exemplo.com.br'
  }

  if (template === 'wifi') {
    const { ssid, password, security } = values.wifi
    if (!ssid) errors['qr-wifi-ssid'] = 'Informe o nome da rede.'
    if (security !== 'nopass' && !password) {
      errors['qr-wifi-password'] = 'Informe a senha da rede ou escolha "Sem senha".'
    }
    else if (security === 'WPA' && password.length < WPA_MIN_PASSWORD_LENGTH) {
      errors['qr-wifi-password'] = `A senha de uma rede WPA tem pelo menos ${WPA_MIN_PASSWORD_LENGTH} caracteres.`
    }
  }

  if (template === 'contact') {
    const { name, phone, email } = values.contact
    if (!name.trim()) errors['qr-contact-name'] = 'Informe o nome do contato.'
    if (!phone.trim() && !email.trim()) errors['qr-contact-phone'] = 'Informe pelo menos um telefone ou e-mail.'
    if (email.trim() && !EMAIL_PATTERN.test(email.trim())) errors['qr-contact-email'] = 'E-mail inválido. Exemplo: nome@empresa.com.br'
  }

  return errors
}

/** Verifica se o texto é um endereço http ou https que o navegador consegue abrir. */
function isWebUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return (url.protocol === 'http:' || url.protocol === 'https:') && url.hostname.length > 0
  }
  catch {
    return false
  }
}

/** Escapa os caracteres que têm significado no formato WIFI: (\ ; , : "). */
function escapeWifiValue(value: string): string {
  return value.replace(/[\\;,:"]/g, char => `\\${char}`)
}

/** Escapa os caracteres que têm significado no vCard (\ , ; e quebra de linha). */
function escapeVCardValue(value: string): string {
  return value.replace(/[\\,;]/g, char => `\\${char}`).replace(/\r?\n/g, '\\n')
}
