# QR Code Studio

Gerador de QR Codes feito com Nuxt 4, TypeScript e Bun para o teste técnico da Supranet. As imagens vêm da API pública do [goQR.me](https://goqr.me/api/). O enunciado está em [instrucoes.md](instrucoes.md).

Dá para digitar um texto ou usar um dos templates (URL, Wi-Fi ou contato), escolher tamanho, cor do QR Code, cor de fundo, formato e nível de correção de erro, ver o resultado e baixar a imagem. Os últimos 10 QR Codes ficam num histórico salvo no navegador, e o botão "Copiar link" gera um endereço que abre o app já com o mesmo QR Code. As configurações preferidas (tamanho, formato, cores e correção) podem ser salvas como padrão do formulário.

## Como rodar com Docker

Só precisa do Docker e de internet (para acessar a API do goQR.me).

```bash
# 1. Clonar o repositório (ou extrair o .zip) e entrar na pasta
git clone https://github.com/RobertJos23/desafio-supranet-qr-code.git
cd desafio-supranet-qr-code

# 2. Build da imagem
docker build -t qr-code-studio .

# 3. Rodar o container
docker run -p 3000:3000 qr-code-studio
```

Depois é só abrir http://localhost:3000.

### Porta

O servidor sobe na porta **3000** dentro do container. Para usar outra porta na sua máquina, mude só o lado esquerdo do `-p`: com `docker run -p 8080:3000 qr-code-studio` a aplicação fica em http://localhost:8080.

### Variáveis de ambiente

Nenhuma é obrigatória, todas têm valor padrão.

| Variável | Padrão | Para que serve |
| --- | --- | --- |
| `PORT` | `3000` | Porta HTTP do servidor |
| `HOST` | `0.0.0.0` | Endereço em que o servidor escuta |
| `NUXT_GOQR_API_URL` | `https://api.qrserver.com/v1/create-qr-code/` | Endpoint do goQR.me que gera os QR Codes |
| `NUXT_GOQR_TIMEOUT` | `10000` | Tempo máximo, em milissegundos, esperando a resposta do goQR.me |
| `NITRO_BUN_IDLE_TIMEOUT` | `30` | Segundos que o servidor do Bun espera antes de derrubar uma conexão sem resposta. Precisa ser maior que o `NUXT_GOQR_TIMEOUT`, senão a conexão cai antes de o erro de demora chegar ao navegador |

Exemplo: `docker run -p 3000:3000 -e NUXT_GOQR_TIMEOUT=5000 qr-code-studio`

## Desenvolvimento

Com o [Bun](https://bun.sh) instalado (usei a versão 1.5.0):

```bash
bun install
bun run dev
```

Ou, só com Docker, `docker compose up`. Ele usa o estágio `dev` do Dockerfile, com o código montado como volume. As duas formas sobem em http://localhost:3000.

| Comando | O que faz |
| --- | --- |
| `bun run dev` | Servidor de desenvolvimento |
| `bun run build` | Build de produção (gera a pasta `.output`) |
| `bun run start` | Sobe o build de produção com o Bun |
| `bun run test` | Testes unitários (`bun test`) |
| `bun run lint` | ESLint |
| `bun run typecheck` | Checagem de tipos do app e dos testes |

## Arquitetura

```
app/
  pages/index.vue           página principal: junta formulário, preview e histórico
  layouts/default.vue       cabeçalho, rodapé e botão de tema
  components/               QrCodeForm, QrCodeWifiFields, QrCodeContactFields, QrCodePreview,
                            QrCodeHistory, QrCodeHistoryCard, AppToaster e ThemeToggle
  composables/              useQrCodeGenerator (busca a imagem e controla os estados), useToast
                            e useModelField (campo de um v-model que é objeto)
  stores/                   stores Pinia do histórico (qrHistory) e das configurações padrão (qrPreferences)
  plugins/                  restauram o histórico e as configurações padrão do localStorage
  utils/                    regras do histórico e das configurações padrão, acesso ao localStorage,
                            URL do proxy, nome do arquivo, link compartilhável e templates
server/
  api/qrcode.get.ts         endpoint que faz o proxy para o goQR.me
  utils/goqr-client.ts      chamada ao goQR.me e tratamento dos erros
  plugins/shutdown.ts       encerra o servidor com Ctrl+C e "docker stop"
shared/
  types/qrcode.ts           tipos das opções do QR Code e do item de histórico
  utils/qrcode.ts           validação das opções, usada no formulário e no servidor
  utils/goqr.ts             montagem da URL do goQR.me
tests/                      testes unitários
```

Principais decisões:

- **Proxy em `server/api`.** O navegador não chama o goQR.me direto: chama `/api/qrcode`, que valida as opções, monta a URL, aplica o timeout e devolve a imagem. Assim a API externa fica num lugar só (e pode ser trocada por variável de ambiente), e como a imagem vem da mesma origem o download funciona sem problema de CORS.
- **Validação compartilhada.** A mesma função (`shared/utils/qrcode.ts`) valida o formulário, para dar o erro na hora, e a query no servidor, que não confia no que vem do cliente. Ela é necessária porque o goQR.me aceita quase tudo calado: um tamanho 2000 ou um formato que não existe viram o valor padrão sem nenhum erro. Ele só responde 400 quando o conteúdo está vazio.
- **Separação de camadas.** O estado do histórico fica numa store Pinia. As regras dele (no máximo 10 itens, sem duplicar, descartar dados corrompidos do storage) são funções puras em `app/utils/history.ts`, cobertas por testes, e o acesso ao `localStorage` fica isolado em `app/utils/storage.ts`. O composable `useQrCodeGenerator` cuida da requisição e dos estados (`idle`, `loading`, `success`, `error`). Os componentes só exibem e emitem eventos, e a página faz a ligação entre eles.
- **Imagem como Blob.** O composable baixa a imagem do proxy e cria uma URL local (`URL.createObjectURL`). Assim o arquivo baixado é exatamente a imagem exibida, o botão "Baixar" usa o atributo `download` com um nome legível (ex.: `qrcode-www-supranet-com-br-300px.png`), e gerar outro QR Code cancela a requisição anterior.
- **Histórico só no navegador.** Como ele vem do `localStorage`, é renderizado dentro de `<ClientOnly>` e o componente é carregado sob demanda (`LazyQrCodeHistory`), o que evita diferença entre o HTML do servidor e o do cliente. As miniaturas usam o próprio proxy em 120 px com `loading="lazy"`. Clicar num item carrega as opções no formulário e mostra a imagem de novo, sem duplicar o item. Com o app aberto em mais de uma aba, a store escuta o evento `storage` e relê o histórico quando outra aba salva, para uma não gravar por cima da outra.
- **Templates.** Além do texto livre, o formulário tem URL, Wi-Fi e contato. Cada um tem os seus campos e monta o conteúdo no formato que a câmera do celular reconhece: na URL entra o `https://` se faltar, o Wi-Fi vira `WIFI:T:WPA;S:rede;P:senha;;` (com os caracteres especiais escapados) e o contato vira um vCard 3.0. As regras ficam em funções puras (`app/utils/qrcode-templates.ts`), com testes, e conferi lendo os QR Codes gerados que o conteúdo volta igual. Na legenda, no histórico e no nome do arquivo aparece uma descrição ("Wi-Fi: Escritório", "Contato: Maria Souza") no lugar do texto técnico, para a senha da rede não ficar à mostra. Se o conteúdo vier de fora (histórico ou link) e não for do template aberto, o formulário volta para "Texto" com o conteúdo como ele é.
- **Link compartilhável.** O link usa na página os mesmos parâmetros do `/api/qrcode` (`/?data=...&size=300&color=...`). Ao abrir, a página lê a query, passa pela mesma validação (o link pode ter sido editado à mão), preenche o formulário já no HTML do servidor e gera a imagem. Depois a query sai da barra de endereço, para um F5 não desfazer o que a pessoa mudou. O QR Code aberto por link não entra no histórico, que guarda só o que a própria pessoa gerou.
- **Configurações padrão.** O botão "Salvar estas configurações como padrão" guarda tamanho, formato, cores e correção numa store Pinia (`qrPreferences`), salva no `localStorage`. O conteúdo fica de fora, por isso só as configurações são validadas antes de salvar. Na próxima visita o formulário já abre assim, a não ser que a página tenha vindo de um link compartilhado, que tem prioridade. Como o padrão só existe no navegador, ele é aplicado depois que a página monta, e o botão "Voltar ao padrão original" fica dentro de `<ClientOnly>`, para o HTML do servidor e o do cliente começarem iguais.
- **Feedback.** Botão com estado de carregamento, avisos (toasts) ao gerar, carregar do histórico, remover ou limpar, erros de validação ao lado de cada campo (com foco no primeiro campo errado) e erro da API no lugar do preview, com o botão "Tentar novamente".
- **Bun em tudo.** Bun é o gerenciador de pacotes (`bun.lock`), o runtime do servidor de produção (preset `bun` do Nitro, que usa o `Bun.serve`) e o executor dos testes (`bun test`).
- **Docker multi-stage.** As dependências são instaladas com `bun install --frozen-lockfile` numa camada que fica em cache enquanto o `bun.lock` não muda, o build roda num estágio separado e a imagem final (`oven/bun:1.5.0-slim`) leva só a pasta `.output`, rodando com um usuário sem privilégios de root. Dentro do container o servidor é o processo principal (PID 1), que o Linux não encerra com Ctrl+C nem com `docker stop` se ninguém tratar esses sinais. Como o preset `bun` do Nitro não trata, um plugin do servidor (`server/plugins/shutdown.ts`) faz isso.
- **Tema claro/escuro** com `@nuxtjs/color-mode`. Segue o tema do sistema até a pessoa escolher um no botão do cabeçalho, e a escolha fica salva.

## Integração com o goQR.me

O fluxo de uma geração:

```
formulário
  -> GET /api/qrcode?data=...&size=300&color=%23000000&bgColor=%23ffffff&format=png&ecc=M
  -> o servidor valida e normaliza as opções
  -> GET https://api.qrserver.com/v1/create-qr-code/?data=...&size=300x300&color=000000&bgcolor=ffffff&format=png&ecc=M
  -> a imagem volta para o navegador
```

- **Parâmetros:** `data` (conteúdo), `size` (sempre quadrado, `300x300`), `color` e `bgcolor` (hexadecimal sem o `#`), `format` (`png`, `svg`, `jpeg` ou `gif`) e `ecc` (nível de correção de erro: `L`, `M`, `Q` ou `H`). A API também gera EPS, mas deixei de fora porque o navegador não consegue mostrar esse formato.
- **Limites:** tamanho de 10 a 1000 px e conteúdo de até 900 caracteres, como diz a documentação. Além disso, o conteúdo precisa caber em bytes no nível de correção escolhido: medi na API 2938 bytes no L, 2319 no M, 1655 no Q e 1268 no H. Isso importa porque acentos e emojis ocupam de 2 a 4 bytes. Quando não cabe, o goQR.me não devolve erro: responde 200 com uma imagem escrita "ERROR". Por isso a validação confere os bytes, e o servidor ainda reconhece essa imagem (vem sempre em PNG de 200x200) e a transforma num erro 400.
- **Erros:** todos chegam na tela com uma mensagem em português.
  - opções inválidas: 400, com a lista dos campos que deram problema;
  - o goQR.me respondeu com erro 4xx: 400; erro 5xx ou uma resposta que não é imagem: 502;
  - o goQR.me não respondeu dentro do timeout: 504; falha de conexão com ele: 502;
  - o navegador sem internet: aviso para verificar a conexão.
- **Cabeçalhos:** a resposta do proxy vai com `Cache-Control` de 1 dia, já que as mesmas opções sempre geram a mesma imagem. Também leva `X-Content-Type-Options: nosniff` e uma `Content-Security-Policy` restritiva, porque o SVG vem de um serviço externo.

## Testes

`bun run test` roda os testes unitários das partes com regra de negócio: a validação das opções, a URL do goQR.me, a URL do proxy, o nome do arquivo de download, as regras do histórico, o link compartilhável, os templates e as configurações padrão. O fluxo na tela (gerar, baixar, histórico, templates, link, configurações padrão, erros, celular) eu conferi no navegador, mas não tem teste automatizado de interface (ver abaixo).

## Correções no projeto base

Encontrei dois problemas que não tinham relação com o desafio e corrigi cada um num commit separado:

1. **`bun run lint` quebrava depois de rodar `bun run typecheck`.** O `nuxt typecheck` gera os tipos num processo separado, que termina logo em seguida, e o `@nuxt/eslint` 0.7 não esperava terminar de gravar o `.nuxt/eslint.config.mjs`. O arquivo ficava vazio, e o lint falhava com `does not provide an export named 'default'` até alguém rodar `dev` ou `build` de novo. A versão 1.x do `@nuxt/eslint` aguarda a gravação, então atualizei o pacote.
2. **O `bun.lock` estava no `.gitignore`.** Sem o lockfile no repositório, cada instalação pegava as versões mais novas permitidas pelo `package.json`, e o build da imagem podia mudar de um dia para o outro. Agora ele é versionado, e o Dockerfile instala com `--frozen-lockfile`.

## O que ficou de fora

- **Teste automatizado de interface.** Usaria o Playwright contra o build de produção, cobrindo gerar, baixar, recarregar a página com o histórico e o erro da API (interceptando a rota `/api/qrcode`), e o `@nuxt/test-utils` para testar os componentes isolados.
