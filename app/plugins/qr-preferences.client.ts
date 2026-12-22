/**
 * Restaura as configurações padrão salvas assim que o app sobe no navegador. A página só as aplica
 * no formulário depois de montada, para o HTML do servidor e o do cliente começarem iguais.
 */
export default defineNuxtPlugin(() => {
  useQrPreferencesStore().restore()
})
