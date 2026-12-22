import type { QrCodePreferences } from '#shared/types/qrcode'

const STORAGE_KEY = 'qr-code-studio:preferences'

/** Configurações padrão do formulário escolhidas pela pessoa, salvas no localStorage do navegador. */
export const useQrPreferencesStore = defineStore('qrPreferences', () => {
  /** Preferências salvas, ou null enquanto a pessoa usa as configurações de fábrica. */
  const saved = ref<QrCodePreferences | null>(null)

  /** Carrega as preferências salvas no navegador. No servidor não faz nada. */
  function restore() {
    if (!import.meta.client) return
    saved.value = parseStoredPreferences(readStorage(STORAGE_KEY))
  }

  /**
   * Salva as configurações como padrão. Devolve false se forem inválidas ou se o navegador não
   * deixar gravar. Salvar as mesmas configurações de fábrica é o mesmo que voltar para elas.
   */
  function save(preferences: QrCodePreferences): boolean {
    const valid = validatePreferences(preferences)
    if (!valid) return false

    if (arePreferencesEqual(valid, FACTORY_PREFERENCES)) {
      reset()
      return true
    }

    if (!writeStorage(STORAGE_KEY, JSON.stringify(valid))) return false
    saved.value = valid
    return true
  }

  /** Volta para as configurações de fábrica. */
  function reset() {
    saved.value = null
    removeStorage(STORAGE_KEY)
  }

  return { saved, restore, save, reset }
})
