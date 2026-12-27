# Design: redesign da home e do catálogo Carbi

> **Status:** atualizado em 2026-12-09 para refletir o sistema editorial vigente em `DESIGN.md`. O plano original foi executado; esta versão registra a direção que ficou no ar.

## Intenção

Refinar a Carbi para que a decisão de compra apareça com clareza e os próprios veículos sejam o foco. As referências enviadas apontam para superfícies claras, módulos compactos, imagens grandes, bastante espaço entre grupos e poucos elementos escuros ou coloridos usados como ênfase.

## Objetivos

- Aplicar a nova direção visual primeiro à home e às áreas públicas de descoberta e inventário: home, busca/listagem de carros e caminhões e páginas públicas de anúncio.
- Dar consistência aos cards, filtros, busca, comparação de preço FIPE, detalhes do veículo e navegação entre essas páginas.
- Usar TASA Orbiter em display, headlines e corpo; Anton apenas como display alternativo em fichas/detalhes densos. Substituir Poppins e Barlow.
- Na grade de anúncios da home, mostrar dois cards por linha em celular e quatro em desktop, conforme pedido anterior.
- Preservar conteúdo, rotas, filtros, ordenação, dados de anúncios, schema, indexação e comportamento atual.
- Manter responsividade, foco visível, navegação por teclado e contraste WCAG AA.

## Proposta visual

### Paleta

- Branco `#FFFFFF`: fundo das páginas e superfícies de leitura.
- Tinta `#111110`: títulos, texto principal, botões, fios fortes e foco.
- Painel `#F9F9F9`: blocos de formulário, painel de placa, card FIPE e superfícies de apoio.
- Cinza de legenda `#6B6B68` e cinza de apoio `#8A8A86`: texto secundário, metadados e notas.
- Fio `rgba(17,17,16,0.09)` e fio forte `rgba(17,17,16,0.20)`: divisores e limites.
- Verde `#1F7A4D` e vermelho `#B3261E`: semântica exclusiva da comparação FIPE (abaixo/acima da tabela).

Não há acento de marca cromático, lima, lilás ou gradiente decorativo. Imagens dos veículos, preço e estado de filtros têm prioridade visual. Cartões e painéis repousam planos, com raio 0 e sem sombra; a separação vem de espaço, painel tonal e fios.

### Tipografia

- Display, headlines e texto corrido: TASA Orbiter. O display usa peso 300, caixa alta e entrelinha curta; headlines e body usam peso 400.
- Anton fica reservado como display alternativo para fichas e detalhes densos; não é a fonte padrão dos títulos da home.
- Metadados, rótulos de campo, passos e legendas: monoespaçada do sistema em minúscula, com `0.01em` de espaçamento.
- A troca das variáveis globais de fonte afeta a tipografia de toda a plataforma. O redesenho de layout e superfície continua faseado; contas, publicação e administração seguem a mesma linguagem, mas têm folhas de estilo próprias.

### Layout e componentes

Home desktop:

```text
┌────────────── navegação leve e compacta ──────────────┐
│ headline e ações diretas  │ imagem ampla do veículo   │
├──────── cartão em destaque com preço e atributos ─────┤
│ quatro anúncios por linha, imagens e FIPE em primeiro │
└───────────────────────────────────────────────────────┘
```

Home celular:

```text
┌──────── navegação ────────┐
│ imagem do veículo         │
│ título TASA, caixa alta   │
│ ação principal            │
│ ações em blocos           │
│ anúncio em destaque      │
│ dois anúncios por linha   │
└───────────────────────────┘
```

Catálogo desktop mantém filtros numa coluna própria e os anúncios numa grade de duas colunas, como na referência de estoque. No celular, busca e filtros permanecem fáceis de alcançar; cards continuam em duas colunas se legibilidade de preço, versão e FIPE for preservada. Caso o conteúdo não caiba, usar uma coluna no catálogo sem alterar a grade compacta da home.

Cards dão mais área à foto, mostram modelo e preço sem truncamento e deixam ano, km, câmbio e FIPE legíveis. Filtros usam superfícies brancas, rótulos em mono minúscula e estado ativo escuro. O preto fica concentrado em uma ação principal por grupo e em alguns módulos de destaque; não vira fundo geral. Cards, botões e campos têm raio 0; sem sombras de card. O FIPE card é um painel `#F9F9F9` chapado, com valor de 30px, gráfico de área e verde/vermelho apenas na comparação.

## Abordagens consideradas

1. **Redesenhar todas as áreas de uma vez.** Entrega uma aparência uniforme mais cedo, mas amplia muito a superfície de regressão porque conta, fluxo de publicação, administração e páginas de inventário usam folhas de estilo diferentes.
2. **Fazer em fases, começando por home e catálogo.** Dá retorno visual rápido na principal jornada de descoberta e permite validar cards e filtros antes de redesenhar conta, publicação e administração. As fontes globais mudam agora; os layouts dessas outras áreas ficam para uma fase posterior.

**Escolha do usuário:** abordagem em fases, começando pela home e pelo catálogo.

## Fora de escopo nesta fase

- Redesenhar páginas autenticadas de conta, chat e notificações.
- Redesenhar fluxos de anunciar carro/caminhão e páginas de administração.
- Alterar autenticação, banco de dados, regras de anúncio, filtros, ordenação, conteúdo SEO ou estratégia de indexação.
- Substituir fotos dos veículos ou adicionar dependências visuais.

## Chamadas deixadas para implementação

- Atualizar os tokens de design e seus arquivos de referência para refletir a nova paleta e tipografia.
- Consolidar busca, filtros, cards, detalhe do anúncio e home sem duplicar regras de estilo.
- Usar imagens existentes, expandindo sua presença nos cards em vez de introduzir elementos decorativos.
- Manter a ordem de trabalho: shell/home, grade e destaque de anúncios, catálogo e filtros, páginas de detalhe, revisão responsiva.
