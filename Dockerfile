# Versão do Bun fixada para o build ser reproduzível (a mesma usada no desenvolvimento)
ARG BUN_VERSION=1.5.0

FROM oven/bun:${BUN_VERSION} AS base
WORKDIR /app

# Desenvolvimento: usado pelo docker-compose.yml (target: dev), com o código montado como volume
FROM base AS dev
ENV HOST=0.0.0.0
ENV PORT=3000
COPY . .
EXPOSE 3000
CMD ["sh", "-c", "bun install && bun run dev"]

# Dependências: copia só os manifestos para esta camada ficar em cache enquanto o bun.lock não mudar.
# O --ignore-scripts pula o "nuxt prepare" do postinstall, que precisa do código e já roda no build.
FROM base AS deps
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --ignore-scripts

# Build: gera o servidor de produção em .output
FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN bun run build

# Produção (estágio padrão do "docker build"): leva só o .output, que já traz o que o servidor usa
FROM oven/bun:${BUN_VERSION}-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=3000
# O Bun derruba a conexão que fica 10 s sem resposta, o mesmo tempo de espera pelo goQR.me.
# Com 30 s, o servidor consegue responder com a mensagem de demora (504) antes disso.
ENV NITRO_BUN_IDLE_TIMEOUT=30
COPY --from=build /app/.output ./.output
USER bun
EXPOSE 3000
CMD ["bun", ".output/server/index.mjs"]
