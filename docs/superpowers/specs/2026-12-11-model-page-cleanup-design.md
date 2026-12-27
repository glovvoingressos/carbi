# Página de modelo (`/[brand]/[model]`) — limpeza editorial

**Status:** aguardando aprovação
**Data:** 2026-12-11
**Escopo:** template `src/app/[brand]/[model]/page.tsx`, `model-page.css` e os componentes usados só nessa página (`FipeHistory`, `YearSelector`, `ReviewSection`, `VideoReviews`, fallback do `CarImage`).

## Por que

A página do link (`/honda/city-sedan`) mistura dois sistemas visuais. O topo já segue o `DESIGN.md` (breadcrumb mono, título TASA, painéis chapados), mas as seções seguintes ainda usam o marketplace antigo: verde-lima `#10B981`, raios de 8–32px, sombras, ícones, rótulos em caixa alta e blocos duplicados. A soma disso é a sensação de bagunça: muita caixa, muita cor e a mesma informação repetida.

## Objetivo

Uma página editorial, calma e legível: o carro e o preço lideram; dados, ficha e conteúdo de apoio descem em hierarquia clara; a linguagem visual é a mesma do restante do site redesenhado.

## Não-objetivos

- Não mudar dados, queries, SEO, metadados, schema ou rotas.
- Não remover seções informativas (versões, veredito, histórico FIPE, texto SEO, avaliações, vídeos, similares, anúncios).
- Não mexer nas páginas de anúncio (`/anuncios/[slug]`) nem nas outras rotas nesta rodada.
- Não introduzir dependências novas.

## Desenho

### Hero
- Desktop em duas colunas: foto 4:3 à esquerda (fundo `#F9F9F9`, contain) e conteúdo à direita. No mobile, foto primeiro, altura natural.
- Foto ausente deixa de ser o quadrado gigante com “IMAGEM INDISPONÍVEL”: vira um painel compacto com legenda mono discreta (“imagem não disponível para 2026”), sem gradiente, blur ou animação.
- À direita: tag do segmento em mono minúscula (sem chip colorido), H1 em TASA caixa alta, linha de metadados mono (`versão · ano`), intro curta, e **um único bloco de preço FIPE** (valor grande + fonte/referência em mono). O ano é trocado por um seletor discreto, alinhado ao rodapé do painel.
- `shortDesc` + `idealFor` viram dois parágrafos de leitura, sem caixas.
- O aviso de versão de catálogo vira uma nota mono, não um alerta verde.

### Números-chave
- Uma faixa com 4 métricas (consumo, potência, torque, porta-malas/caçamba), separadas por fios finos, sem ícones, sem cartões e sem repetir o preço FIPE.
- Remove o card “Estatísticas” da sidebar e o grid duplicado de stats no mobile.

### Ficha técnica
- Uma única seção "Ficha técnica" com três grupos separados por fios: especificações gerais, motor e segurança/tecnologia.
- Linhas label mono minúscula à esquerda, valor em tinta à direita; “não informado” em cinza suave. Sem `card`, sem raio, sem sombra.

### Versões
- Lista de links em texto (não pílulas), com a versão atual em tinta e as demais em cinza, separadas por fio.

### Veredito
- Duas colunas “pontos fortes” / “pontos fracos” com rótulo mono, marcadores neutros (`+` / `−`). Verde e vermelho continuam exclusivos da FIPE.

### Histórico FIPE
- Sai o cabeçalho preto com ícone e pílula. Vira painel `#F9F9F9` chapado com título mono.
- Anos em linhas compactas (ano · valor · variação), com o ano atual destacado por peso/fio. Verde só na variação FIPE.

### Conteúdo de apoio
- Texto SEO mantém conteúdo, ganha largura de leitura (65–75ch), rótulo mono e CTA preto retangular “Ver ofertas”.
- “Vez dos experts” perde o quadrado vermelho; título e link em texto. Estado vazio vira linha discreta.
- “Voz do dono” mantém função e formulário; visual passa a painel/fio, estrelas em tinta, prós/contras neutros.
- CTA “Quer anunciar seu carro?” sai do meio da leitura e vira uma faixa curta logo acima de “Anúncios deste modelo”.

### Cabeçalhos e ritmo
- Seções com espaço vertical de 64–96px e fios de 1px, sem fundo cinza.
- Títulos de seção em TASA (sem caixa alta), rótulos mono minúsculos.
- Grids de similares e anúncios mantêm 2/4 colunas; espaçamento alinhado ao resto do site.

### Responsivo
- Hero empilha abaixo de ~900px; métricas em 2×2; ficha em coluna única.
- Sidebar deixa de existir; o conteúdo usa a largura do container com leitura limitada.

## Arquivos

- `src/app/[brand]/[model]/page.tsx` — nova composição e classes.
- `src/app/[brand]/[model]/model-page.css` — reescrita das regras da página no sistema editorial.
- `src/components/car/FipeHistory.tsx` — versão editorial.
- `src/components/car/YearSelector.tsx` — seletor discreto.
- `src/components/car/ReviewSection.tsx` e `src/components/car/VideoReviews.tsx` — ajuste visual, comportamento intacto.
- `src/components/car/CarImage.tsx` — fallback compacto/editorial (comportamento de candidatos intacto).

## Critérios de aceite

- Nenhum `#10B981`, raio > 0 ou sombra visível no escopo da página.
- Nenhuma informação repetida (preço, potência, torque aparecem uma vez).
- Página sem imagem não tem área cinza gigante.
- Mesma página em 390px, 846px e ≥1280px sem overflow ou blocos quebrados.
- `npm run build` passa; SEO/metadados inalterados.
