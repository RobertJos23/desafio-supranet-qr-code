/**
 * Restaura o histórico do localStorage assim que o app sobe no navegador.
 * Os componentes que mostram o histórico ficam dentro de <ClientOnly>, então
 * isso não causa diferença entre o HTML do servidor e o do cliente.
 */
export default defineNuxtPlugin(() => {
  useQrHistoryStore().restore()
})
