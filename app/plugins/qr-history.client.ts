/**
 * Restaura o histórico do localStorage assim que o app sobe no navegador e passa a acompanhar
 * as mudanças feitas em outras abas. Os componentes que mostram o histórico ficam dentro de
 * <ClientOnly>, então isso não causa diferença entre o HTML do servidor e o do cliente.
 */
export default defineNuxtPlugin(() => {
  const history = useQrHistoryStore()
  history.restore()
  history.syncWithOtherTabs()
})
