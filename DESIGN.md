---
name: Carbi
description: Marketplace editorial de seminovos com preço claro, FIPE e conversa direta
colors:
  ink: "#111110"
  paper: "#FFFFFF"
  panel: "#F9F9F9"
  muted: "#6B6B68"
  faint: "#8A8A86"
  line: "rgba(17, 17, 16, 0.09)"
  line-strong: "rgba(17, 17, 16, 0.20)"
  fipe-below: "#1F7A4D"
  fipe-above: "#B3261E"
typography:
  display:
    fontFamily: "TASA Orbiter, system-ui, sans-serif"
    fontSize: "clamp(2.8rem, 5.2vw, 4.4rem)"
    fontWeight: 300
    lineHeight: 0.92
    letterSpacing: "-0.05em"
  headline:
    fontFamily: "TASA Orbiter, system-ui, sans-serif"
    fontSize: "clamp(2rem, 3.6vw, 3rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.045em"
  title:
    fontFamily: "TASA Orbiter, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.1
    letterSpacing: "-0.03em"
  body:
    fontFamily: "TASA Orbiter, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.01em"
  accent:
    fontFamily: "Anton, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 2.5vw, 2rem)"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "-0.01em"
rounded:
  surface: "0px"
  pill: "999px"
  circle: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
  3xl: "64px"
  section: "clamp(88px, 10vw, 140px)"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.surface}"
    padding: "0 22px"
    height: "50px"
  button-primary-hover:
    backgroundColor: "#000000"
    textColor: "{colors.paper}"
    rounded: "{rounded.surface}"
    padding: "0 22px"
    height: "50px"
  link-underline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "0 0 6px"
  field:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "10px 0"
  card-panel:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "24px"
  fipe-card:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.surface}"
    padding: "24px"
  fipe-badge-below:
    backgroundColor: "{colors.fipe-below}"
    textColor: "{colors.paper}"
    rounded: "{rounded.surface}"
    padding: "5px 10px"
  fipe-badge-above:
    backgroundColor: "{colors.fipe-above}"
    textColor: "{colors.paper}"
    rounded: "{rounded.surface}"
    padding: "5px 10px"
---

# Design System: Carbi

## Overview

**Creative North Star: "A Revista de Garagem"**

A Carbi deve parecer uma revista de carros com a mesa de negociação aberta ao lado: o veículo é a história, os dados são as legendas, e o preço não esconde nada. A tela é branca, a tipografia é grande e direta, e o espaço em branco tem a mesma importância que a informação.

A interface é editorial, não é uma grade genérica de marketplace. Imagens ocupam área real, títulos aparecem em TASA, rótulos pequenos usam monoespaçada e cada seção é separada por espaço e fios finos, não por cartões arredondados. O preto é a ação; o verde e o vermelho existem apenas para dizer se o anúncio está abaixo ou acima da FIPE.

**Key Characteristics:**
- Branco como base, tinta `#111110` como voz, painel `#F9F9F9` como superfície de apoio.
- Zero cantos arredondados em superfícies, botões, campos e cartões.
- Nenhum lima, nenhum gradiente decorativo, nenhuma sombra de card.
- Imagens grandes, tipografia TASA e legendas em monoespaçada minúscula.
- Verde e vermelho são semânticos e exclusivos da comparação FIPE.

## Colors

A paleta é quase toda neutra. O contraste vem da escala de cinzas e da imagem; a cor entra somente quando o dado exige uma leitura rápida.

### Primary
- **Tinta Carbi** (`#111110`): títulos, texto principal, botões, fios fortes e foco. É a cor de ação e de leitura.
- **Papel** (`#FFFFFF`): fundo de página, cards de anúncio, formulários e áreas de respiro.

### Neutral
- **Painel de apoio** (`#F9F9F9`): blocos de formulário, painel de placa, card FIPE e superfícies que precisam de separação sem borda pesada.
- **Cinza de legenda** (`#6B6B68`): texto secundário, descrições e rótulos.
- **Cinza de apoio** (`#8A8A86`): metadados, notas e texto terciário.
- **Fio** (`rgba(17, 17, 16, 0.09)`): divisores, bordas de 1px e guias de gráfico.
- **Fio forte** (`rgba(17, 17, 16, 0.20)`): fios de campos, sublinhados e limites de controles.

### Semantic
- **FIPE abaixo** (`#1F7A4D`): anúncio abaixo da tabela. Texto branco sobre o selo.
- **FIPE acima** (`#B3261E`): anúncio acima da tabela. Texto branco sobre o selo.

### Named Rules
**The No Lime Rule.** O lima não faz parte da identidade atual. Ele não volta como acento, fundo, hover ou detalhe.

**The FIPE Accent Rule.** Verde e vermelho só aparecem em comparações FIPE. Se não há comparação, a tela permanece neutra.

## Typography

**Display Font:** TASA Orbiter (fallback system-ui, sans-serif)
**Body Font:** TASA Orbiter (fallback system-ui, sans-serif)
**Accent Display:** Anton (fallback system-ui, sans-serif)
**Label/Mono Font:** ui-monospace, SFMono-Regular, Menlo, monospace

**Character:** TASA carrega a voz editorial em títulos amplos e texto corrente; Anton é reservado para títulos densos de ficha/detalhe quando a leitura precisa de mais peso. A monoespaçada minúscula é a assinatura dos metadados: placa, ano, km, FIPE, passos e rótulos.

### Hierarchy
- **Display** (TASA, 300, `clamp(2.8rem, 5.2vw, 4.4rem)`, 0.92): heros e títulos de abertura em caixa alta.
- **Headline** (TASA, 400, `clamp(2rem, 3.6vw, 3rem)`, 1): títulos de seção e de etapa.
- **Title** (TASA, 400, `1.5rem`, 1.1): modelo do anúncio, títulos de card e cabeçalhos de formulário.
- **Body** (TASA, 400, `1rem`, 1.6): leitura corrente, máximo de 65–75ch.
- **Label** (mono, 400, `0.6875rem`, 1.4, lowercase): metadados e rótulos de campo.

### Named Rules
**The Uppercase Display Rule.** Caixa alta é para display e hero. Títulos de seção, etapas e cards ficam em caixa normal; rótulos monoespaçados ficam em minúscula.

**The One Family Rule.** TASA é a voz principal. Anton só entra como display alternativo em fichas e detalhes densos; não misture as duas no mesmo bloco.

## Layout

O conteúdo vive em um container de até **1400px**, com gutters de **24px** no celular e **48px** no desktop. A home abre em duas colunas no desktop (texto à esquerda, imagem 4:3 à direita), com o texto em coluna de leitura e a imagem ocupando o restante. O grid de anúncios é de **4 colunas** no desktop, **3** em telas médias e **2** no celular.

As seções são separadas por ritmo vertical de **88–140px**, com metadados no topo e fios finos entre grupos. Formulários de fluxo usam a proporção **1.32fr / 0.68fr** (formulário + prévia ao vivo). A autenticação usa um painel de até **560px**, centrado, com campos de fio inferior.

## Elevation & Depth

O sistema é **plano por padrão**. Não há sombras de card, elevação no hover ou vidro fosco decorativo. Profundidade vem de três recursos: o painel `#F9F9F9` sobre o papel branco, fios de 1px e mudança de peso tipográfico.

A única exceção é a janela de autenticação: um overlay branco translúcido com desfoque cobre o anúncio para dar foco ao cartão. Ele é modal, não é decoração do sistema.

### Named Rules
**The Flat-By-Default Rule.** Se uma superfície precisa de sombra para parecer separada, a solução é espaço, fio ou painel tonal — não uma sombra.

## Shapes

Superfícies, botões, campos, cards e painéis têm **raio 0**. Não há o “card kit” arredondado. As únicas formas curvas são funcionais: ícones circulares de ação, dots de etapa, pontos do gráfico FIPE e o selo/controle de filtros em formato pill. A borda é sempre fina, quando existe.

## Components

### Buttons
- **Shape:** retangular, raio 0.
- **Primary:** fundo `#111110`, texto branco, altura 50px, padding lateral 22px; hover preto puro e deslocamento de 1px.
- **Secondary / links:** sublinhado de 1px, texto de tinta; o link secundário usa fio mais claro. O CTA do hero “Anunciar grátis” é um botão preto quadrado.
- **Focus:** outline de 3px na tinta, offset 3px.

### Fields
- **Style:** fundo transparente, sem caixa; apenas fio inferior de 1px. Labels em mono minúscula.
- **Focus:** o fio inferior vira tinta; sem anel/glow.
- **Textarea:** caixa de 1px com raio 0, para leitura longa.

### Cards / Containers
- **Ad cards:** imagem 4:3 sem moldura, fundo branco, sem borda e sem sombra. Marca em mono minúscula, modelo em TASA, preço em TASA e metadados em mono de 12px.
- **Support panels:** `#F9F9F9`, raio 0, padding 24px; usados para placa, formulário e FIPE.
- **FIPE card:** painel `#F9F9F9` chapado, valor grande de 30px, gráfico de área com ponto do anúncio, escala pontilhada e rodapé mono. Sem raio e sem sombra. No desktop, vira grid de duas colunas: os números (fipe hoje, mês de referência, comparação, legenda do histórico) empilhados à esquerda e o gráfico à direita, dimensionado pela coluna para não esticar em altura.
- **Área do membro:** mesma linguagem do site. Cabeçalho com rótulo mono lowercase e título TASA em caixa alta; abas separadas por fio de 1px (sem pílulas); listas de anúncios e conversas em linhas com fio; estado vazio em painel `#F9F9F9` chapado com CTA preto quadrado. Sem lima, sem vidro fosco e sem cards arredondados.
- **Auth:** cartão de 560px, raio 0, com fios e campos sublinhados; o modal usa overlay desfocado.

### Badges
- **FIPE:** fundo verde `#1F7A4D` ou vermelho `#B3261E`, texto branco, raio 0, mono de 10px. A cor só comunica abaixo/acima da tabela.

## Do's and Don'ts

**Do**
- Use branco, tinta e painel `#F9F9F9` para criar hierarquia.
- Deixe a imagem e o dado do carro liderarem; o texto é curadoria, não decoração.
- Use TASA para display/headline/body e mono minúscula para metadados.
- Separe seções com espaço e fios finos.
- Use verde/vermelho apenas na comparação FIPE.
- Mantenha raio 0 em superfícies e controles; círculos só para ações funcionais.

**Don't**
- Não use lima, lilás, gradientes decorativos ou glassmorphism.
- Não use sombras de card ou elevação no hover.
- Não arredonde cards, botões, campos ou painéis.
- Não use DM Sans, Poppins, Barlow ou outra família fora de TASA/Anton.
- Não use caixa alta em rótulos pequenos ou em títulos de seção.
- Não transforme a página em uma grade de cards idênticos; o layout é editorial.
