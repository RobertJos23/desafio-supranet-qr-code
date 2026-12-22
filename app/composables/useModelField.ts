import type { Ref, WritableComputedRef } from 'vue'

/**
 * Cria um computed de leitura e escrita para uma propriedade de um v-model que é um objeto.
 * Ao escrever, troca o objeto inteiro em vez de alterar o do componente pai.
 */
export function useModelField<T extends object, K extends keyof T>(model: Ref<T>, field: K): WritableComputedRef<T[K]> {
  return computed<T[K]>({
    get: () => model.value[field],
    set: (value) => {
      model.value = { ...model.value, [field]: value }
    }
  })
}
