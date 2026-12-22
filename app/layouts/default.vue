<template>
  <div class="layout">
    <header class="layout__header">
      <div class="container layout__header-inner">
        <NuxtLink to="/" class="brand">
          <img
            src="/favicon.svg"
            alt=""
            width="32"
            height="32"
            class="brand__logo"
          >
          <span class="brand__name">QR Code Studio</span>
        </NuxtLink>

        <!-- O tema só é conhecido no navegador; renderizar no servidor daria diferença na hidratação -->
        <ClientOnly>
          <ThemeToggle />
        </ClientOnly>
      </div>
    </header>

    <main class="container layout__main">
      <slot />
    </main>

    <footer class="layout__footer">
      <div class="container">
        QR Codes gerados pela API pública do
        <a href="https://goqr.me/api/" target="_blank" rel="noopener noreferrer">goQR.me</a>.
      </div>
    </footer>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

.layout__header {
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
}

.layout__header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 4rem;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 0.625rem;
  color: var(--color-text);
  text-decoration: none;
}

.brand__name {
  font-size: 1.125rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.layout__main {
  flex: 1;
  padding-block: clamp(1.25rem, 4vw, 2.5rem);
}

.layout__footer {
  padding-block: 1.25rem;
  border-top: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: 0.875rem;
  text-align: center;
}
</style>
