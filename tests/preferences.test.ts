import { describe, expect, test } from 'bun:test'
import type { QrCodePreferences } from '../shared/types/qrcode'
import { DEFAULT_QR_CODE_OPTIONS } from '../shared/utils/qrcode'
import {
  FACTORY_PREFERENCES,
  arePreferencesEqual,
  parseStoredPreferences,
  pickPreferences,
  validatePreferences
} from '../app/utils/preferences'

const preferences: QrCodePreferences = { size: 500, color: '#1d4ed8', bgColor: '#ffffff', format: 'svg', ecc: 'H' }

describe('pickPreferences', () => {
  test('fica com tudo menos o conteúdo', () => {
    expect(pickPreferences({ ...preferences, data: 'https://www.supranet.com.br' })).toEqual(preferences)
  })

  test('as configurações de fábrica são as opções padrão do formulário', () => {
    expect(FACTORY_PREFERENCES).toEqual(pickPreferences(DEFAULT_QR_CODE_OPTIONS))
  })
})

describe('validatePreferences', () => {
  test('aceita e normaliza as cores', () => {
    expect(validatePreferences({ ...preferences, color: '#1D4ED8', bgColor: 'fff' })).toEqual(preferences)
  })

  test('recusa cores iguais, tamanho fora da faixa e formato desconhecido', () => {
    expect(validatePreferences({ ...preferences, bgColor: '#1d4ed8' })).toBeNull()
    expect(validatePreferences({ ...preferences, size: 5000 })).toBeNull()
    expect(validatePreferences({ ...preferences, format: 'bmp' })).toBeNull()
  })

  test('recusa o que não é objeto', () => {
    expect(validatePreferences(null)).toBeNull()
    expect(validatePreferences('png')).toBeNull()
  })

  test('ignora campos que não são preferência', () => {
    expect(validatePreferences({ ...preferences, data: 'não deve vir junto', extra: true })).toEqual(preferences)
  })
})

describe('parseStoredPreferences', () => {
  test('lê o que foi salvo', () => {
    expect(parseStoredPreferences(JSON.stringify(preferences))).toEqual(preferences)
  })

  test('nada salvo, JSON quebrado ou dado inválido viram null', () => {
    expect(parseStoredPreferences(null)).toBeNull()
    expect(parseStoredPreferences('{quebrado')).toBeNull()
    expect(parseStoredPreferences(JSON.stringify({ ...preferences, ecc: 'X' }))).toBeNull()
  })
})

describe('arePreferencesEqual', () => {
  test('compara campo a campo', () => {
    expect(arePreferencesEqual(preferences, { ...preferences })).toBe(true)
    expect(arePreferencesEqual(preferences, { ...preferences, size: 300 })).toBe(false)
  })
})
