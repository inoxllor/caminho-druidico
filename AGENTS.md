# Caminho Druídico: contexto para agentes de IA

Aplicação web instalável (PWA) que funciona sem rede: HTML, CSS e JavaScript simples, sem framework. Publicada no GitHub Pages a partir do `main`.

## Regras

- Português de Portugal no código, nos textos e nos commits. Cada texto novo no ecrã leva a tradução em `i18n/en-GB.js`; números, datas e combinações em `js/00-idioma.js`.
- `js/` são scripts clássicos, sem `import`/`export`, que partilham o âmbito global e carregam pela ordem numérica. Um ficheiro posterior pode substituir funções de um anterior: procurar o nome em todos com `grep -n` antes de alterar.
- Ficheiro novo em `js/`: juntá-lo ao `index.html` e à lista `PRECACHE` em `sw.js`.
- Mudou código ou a lista `PRECACHE`: subir `VERSION` em `sw.js`, senão quem tem a aplicação instalada fica com a versão antiga.
- Tudo tem de funcionar sem rede e também no ficheiro único (`npm run build:single`). Não acrescentar dependências externas.
- Os dados do utilizador ficam no aparelho: não os enviar para fora e não partir o que já está guardado.
- Distinguir o que é antigo, medieval e moderno, com a fonte (`js/32-saber-origem.js`). Não inventar tradições nem citações, nem copiar textos de livros.
- Projeto independente, sem ligação à OBOD: não o sugerir em nenhum texto.
- `js/vendor-*.js` são gerados ou de terceiros: não editar. O Three.js gera-se com `tools/build-three.mjs`.
- Funcionalidade nova leva teste em `tests/`.

## Mapa de ficheiros

| Ficheiros | Conteúdo |
|---|---|
| `js/03-nucleo.js` | dados do Ogham e base da aplicação |
| `js/01`, `07`, `09`, `15` | fases da Lua, astronomia, elemento do dia e meteorologia |
| `js/02`, `05`, `36`, `42` | tarot: cartas, tiragens, sentidos avançados, desenho em vitral |
| `js/06`, `25`, `29` | runas: galeria, estudo, tiragens |
| `js/21`, `23`, `16`, `13` | Ogham, apresentação das leituras, baralhar, guia de tiragem |
| `js/08`, `18`, `24`, `40` | navegação, cabeçalhos das secções, percurso do «Hoje» |
| `js/27` | cartão do «Hoje» e roda das árvores |
| `js/22`, `35`, `45` | meditações, sons e chakras |
| `js/34`, `47` | constelações e antepassados; campo 3D |
| `js/38-bosque*.js` | bosque: dados, desenho, som e lógica |
| `js/28`, `46` | diário cifrado, fotos e cadernos |
| `js/26`, `41`, `32`, `37` | plantas, tríades, origem do saber, elementos |
| `js/20`, `30`, `31`, `44` | uso sem rede, acessibilidade, ajustes |
| `js/14` | interpretação local, com API opcional |
| `css/app.css` | todos os estilos |
| `tools/` | servidor local e montagem do site e do ficheiro único |

O cabeçalho de cada ficheiro diz o que faz: `head -12 js/NN-*.js`.

## Comandos

```bash
npm ci
npx playwright install chromium   # uma vez
npm run test:unit                 # rápido, sem navegador
npm test                          # tudo, alguns minutos
npm run serve                     # http://localhost:8080/
```

## Entregar

- Uma tarefa, um ramo, um PR para o `main`. Nunca push direto: o `main` é publicado.
- Antes do PR: `npm test`. Dizer no PR o que se correu.
- O CI corre os testes em cada PR. Depois, o Gemini comenta: são conselhos, a confirmar no código antes de aplicar.
- Quem integra os PRs é o dono do repositório.

## Não ler

`node_modules/`, `package-lock.json`, `js/vendor-*.js`. `i18n/en-GB.js` só com `grep`.
