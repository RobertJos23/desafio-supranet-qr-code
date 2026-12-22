import { describe, expect, test } from 'bun:test'
import type { QrCodeHistoryItem, QrCodeOptions } from '../shared/types/qrcode'
import { HISTORY_LIMIT, addToHistory, createHistoryItem, parseStoredHistory } from '../app/utils/history'

const baseOptions: QrCodeOptions = {
  data: 'https://www.supranet.com.br',
  size: 300,
  color: '#000000',
  bgColor: '#ffffff',
  format: 'png',
  ecc: 'M'
}

/** Cria um item de histórico só com o conteúdo diferente. */
function itemWith(data: string): QrCodeHistoryItem {
  return createHistoryItem({ ...baseOptions, data })
}

/** Conteúdos da lista na ordem em que aparecem. */
function contents(items: readonly QrCodeHistoryItem[]) {
  return items.map(item => item.options.data)
}

describe('createHistoryItem', () => {
  test('guarda uma cópia das opções e a data em ISO', () => {
    const item = createHistoryItem(baseOptions, new Date('2026-12-22T10:30:00.000Z'))

    expect(item.options).toEqual(baseOptions)
    expect(item.options).not.toBe(baseOptions)
    expect(item.createdAt).toBe('2026-12-22T10:30:00.000Z')
  })

  test('cada item recebe um id diferente', () => {
    const ids = new Set(Array.from({ length: 50 }, () => createHistoryItem(baseOptions).id))
    expect(ids.size).toBe(50)
  })
})

describe('addToHistory', () => {
  test('coloca o novo item no topo sem alterar a lista original', () => {
    const items = [itemWith('b'), itemWith('a')]
    const result = addToHistory(items, itemWith('c'))

    expect(contents(result)).toEqual(['c', 'b', 'a'])
    expect(contents(items)).toEqual(['b', 'a'])
  })

  test('gerar de novo as mesmas opções sobe o item em vez de duplicar', () => {
    const again = itemWith('a')
    const result = addToHistory([itemWith('b'), itemWith('a')], again)

    expect(contents(result)).toEqual(['a', 'b'])
    expect(result[0]).toBe(again)
  })

  test('mesmo conteúdo com outra configuração conta como outro QR Code', () => {
    const result = addToHistory([itemWith('a')], createHistoryItem({ ...baseOptions, data: 'a', format: 'svg' }))
    expect(result).toHaveLength(2)
  })

  test(`guarda no máximo ${HISTORY_LIMIT} itens e descarta os mais antigos`, () => {
    let items: QrCodeHistoryItem[] = []
    for (let index = 1; index <= HISTORY_LIMIT + 2; index++) {
      items = addToHistory(items, itemWith(`item ${index}`))
    }

    expect(items).toHaveLength(HISTORY_LIMIT)
    expect(items[0]?.options.data).toBe(`item ${HISTORY_LIMIT + 2}`)
    expect(contents(items)).not.toContain('item 1')
    expect(contents(items)).not.toContain('item 2')
  })
})

describe('parseStoredHistory', () => {
  test('lê o histórico salvo', () => {
    const items = [itemWith('b'), itemWith('a')]
    expect(parseStoredHistory(JSON.stringify(items))).toEqual(items)
  })

  test('sem nada salvo, com JSON quebrado ou fora do formato devolve lista vazia', () => {
    expect(parseStoredHistory(null)).toEqual([])
    expect(parseStoredHistory('')).toEqual([])
    expect(parseStoredHistory('{quebrado')).toEqual([])
    expect(parseStoredHistory('{"items": []}')).toEqual([])
  })

  test('descarta os itens inválidos e mantém os bons', () => {
    const good = itemWith('ok')
    const raw = JSON.stringify([
      good,
      null,
      'texto',
      { ...good, id: 123 },
      { ...good, createdAt: 'ontem' },
      { ...good, options: { ...good.options, size: 5000 } },
      { ...good, options: { ...good.options, format: 'bmp' } },
      { id: 'sem-opcoes', createdAt: good.createdAt }
    ])

    expect(parseStoredHistory(raw)).toEqual([good])
  })

  test(`nunca devolve mais que ${HISTORY_LIMIT} itens`, () => {
    const items = Array.from({ length: HISTORY_LIMIT + 5 }, (_, index) => itemWith(`item ${index}`))
    expect(parseStoredHistory(JSON.stringify(items))).toHaveLength(HISTORY_LIMIT)
  })
})
