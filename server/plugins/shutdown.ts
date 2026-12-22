/**
 * Encerra o servidor ao receber Ctrl+C (SIGINT) ou "docker stop" (SIGTERM).
 *
 * No container o servidor roda como PID 1, e o Linux não aplica a ação padrão dos sinais a esse
 * processo: sem um handler, os dois são ignorados e o container só para quando é morto à força.
 * O preset bun do Nitro não registra esses handlers, por isso eles ficam aqui.
 */
export default defineNitroPlugin(() => {
  // No "nuxt dev" quem cuida dos sinais é o próprio CLI do Nuxt
  if (import.meta.dev) return

  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => process.exit(0))
  }
})
